// 트윈 영상: twin-meter 가 방을 재는 동안 1 초마다 적은 세상의 면 (surface.ply) 을 차례로 그린다. 끝에 원래 방 (진짜 역할을 한 시뮬레이터의 월드) 을 같은 자리에서 겹쳐 견준다.
//   measure_film <녹화 폴더> <원래 방.yaml> <로봇.urdf> <w> <h> video > raw.rgb
//   measure_film … <w> <h> <초> [twin|real] > still.rgb
// 녹화 폴더: film/surfaces.log (파일 · 시각 · 넓이), film/body.log (시각 · twin 이 안 로봇 자리), true.log (시각 · 진짜 자리), last.ply (다듬은 마지막 세상)
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <fstream>
#include <memory>
#include <sstream>
#include <string>
#include <vector>

#include "srf_simulator/config/world_config.hpp"
#include "srf_simulator/render/gpu_renderer.hpp"
#include "srf_simulator/render/scene_source.hpp"
#include "srf_simulator/robot.hpp"
#include "srf_simulator/world.hpp"
#include "srf_twin/world/map_world.hpp"

namespace sim = srf_simulator;
namespace rd = srf_simulator::render;
using Row = std::vector<double>;

constexpr double kGrow = 9.4, kWipe = 10.4, kWipeFor = 1.3, kBack = 12.7, kEnd = 14.6;  // 영상의 초

static std::vector<Row> rows(const std::string& file) {
  std::ifstream in(file); std::vector<Row> out; std::string line;
  while (std::getline(in, line)) { std::istringstream s(line); Row r; double v; while (s >> v) r.push_back(v); if (r.size() >= 4) out.push_back(r); }
  if (out.empty()) std::fprintf(stderr, "empty %s\n", file.c_str()), std::exit(1);
  return out;
}
static Row at(const std::vector<Row>& all, double t) {
  const auto next = std::lower_bound(all.begin(), all.end(), t, [](const Row& r, double v) { return r[0] < v; });
  if (next == all.begin()) return all.front();
  if (next == all.end()) return all.back();
  const Row &a = *(next - 1), &b = *next; const double u = (t - a[0]) / std::max(1e-9, b[0] - a[0]);
  return {t, a[1] + u * (b[1] - a[1]), a[2] + u * (b[2] - a[2]), a[3] + u * std::remainder(b[3] - a[3], 2 * M_PI)};
}
static double ease(double u) { u = std::clamp(u, 0., 1.); return u * u * (3 - 2 * u); }

int main(int argc, char** argv) {
  const std::string dir = argv[1], mode = argv[6], side = argc > 7 ? argv[7] : "";
  struct Surface { std::string file; double time; };
  std::vector<Surface> surfaces;
  { std::ifstream in(dir + "/film/surfaces.log"); std::string f; double t, a; while (in >> f >> t >> a) surfaces.push_back({dir + "/" + f, t}); }
  const auto body = rows(dir + "/film/body.log"), truth = rows(dir + "/true.log");
  const double first = surfaces.front().time, last = surfaces.back().time;

  // twin 의 좌표 (재기 시작한 자리) → 원래 방의 좌표: 로봇이 지나간 자취 둘을 맞춘다 (2D 회전 + 이동, 최소 제곱). 크기는 안 맞춘다
  double n = 0, mx = 0, my = 0, ux = 0, uy = 0, c = 0, s = 0;
  std::vector<std::array<double, 4>> pairs;
  for (double t = first; t < last; t += 0.25) { const Row b = at(body, t), w = at(truth, t); pairs.push_back({b[1], b[2], w[1], w[2]}), ++n, mx += b[1], my += b[2], ux += w[1], uy += w[2]; }
  mx /= n, my /= n, ux /= n, uy /= n;
  for (const auto& p : pairs) c += (p[0] - mx) * (p[2] - ux) + (p[1] - my) * (p[3] - uy), s += (p[0] - mx) * (p[3] - uy) - (p[1] - my) * (p[2] - ux);
  const double turn = std::atan2(s, c), tx = ux - (mx * std::cos(turn) - my * std::sin(turn)), ty = uy - (mx * std::sin(turn) + my * std::cos(turn));
  double off = 0; for (const auto& p : pairs) off += std::pow(p[0] * std::cos(turn) - p[1] * std::sin(turn) + tx - p[2], 2) + std::pow(p[0] * std::sin(turn) + p[1] * std::cos(turn) + ty - p[3], 2);
  std::fprintf(stderr, "turn %.3f rad, shift %.3f %.3f m, robot off by %.3f m rms\n", turn, tx, ty, std::sqrt(off / n));
  const rd::Pose onto = rd::Pose::translation(tx, ty, 0) * rd::Pose::yaw(turn);

  const auto packages = sim::with_simulator_package({});
  sim::World room(sim::WorldConfig::load(argv[2], packages));
  room.step(0.002);
  std::vector<rd::Instance> real;
  rd::add_basic_world_instances(room, real);
  std::erase_if(real, [](const rd::Instance& i) { if (!i.mesh) return false; float far = 0; for (const auto& t : i.mesh->positions) for (const auto& v : t) far = std::max({far, std::abs(v.x), std::abs(v.y)}); return far > 8; });  // 방 밖의 끝없는 바닥
  const rd::RobotMesh mesh(argv[3], packages);

  rd::Lighting light; light.key = .62F, light.fill = .18F, light.sky = {.66F, .66F, .68F}, light.ground = {.44F, .43F, .42F}, light.background = {0, 0, 0};
  rd::Lighting flat = light; flat.key = flat.fill = 0, flat.sky = flat.ground = {.8F, .8F, .8F};  // 면의 색은 카메라가 본 색이라 빛이 이미 들어 있다
  rd::RenderOptions options; options.threads = 6, options.vignette = 0;
  rd::Camera cam; cam.width = std::stoi(argv[4]), cam.height = std::stoi(argv[5]); const bool tall = cam.height > cam.width; cam.set_fov(tall ? .72 : 1.0), cam.far = 60;

  rd::Lighting bright = light; bright.key = 1.6F, bright.fill = .7F, bright.sky = {1.7F, 1.7F, 1.75F}, bright.ground = {1.1F, 1.1F, 1.1F};  // 검은 로봇이 검은 바탕에 묻히지 않게
  rd::Frame twin_frame, real_frame, robot_frame; std::vector<rd::Instance> map; int shown = -1;
  for (int f = 0; f < static_cast<int>(kEnd * 30); ++f) {
    const double t = f / 30.0;
    if (mode != "video" && t + 1e-6 < std::stod(mode)) continue;
    const double when = first + (last - first) * std::clamp(t / kGrow, 0., 1.);
    int now = static_cast<int>(surfaces.size());
    if (t < kGrow) for (now = 0; now + 1 < static_cast<int>(surfaces.size()) && surfaces[now + 1].time <= when; ) ++now;
    if (now != shown) {
      map.clear(), shown = now;
      const srf_twin::MapWorld one(now == static_cast<int>(surfaces.size()) ? dir + "/last.ply" : surfaces[now].file);
      one.add_render_instances(map);
      for (auto& i : map) i.pose = onto * i.pose;
    }
    const Row b = at(body, when);
    const srf_engine::msgs::Pose2D robot{b[1] * std::cos(turn) - b[2] * std::sin(turn) + tx, b[1] * std::sin(turn) + b[2] * std::cos(turn) + ty, b[3] + turn};
    const Row w = at(truth, when); const srf_engine::msgs::Pose2D real_robot{w[1], w[2], w[3]};

    const double u = ease((t - .6) / 5.0);  // 로봇 곁에서 방 전체로
    const rd::Vec3 look{(1 - u) * robot.x + u * 1.5, (1 - u) * robot.y + u * (tall ? .5 : .2), .1};
    const double az = -2.35 + .62 * t / kEnd, el = .52 + .42 * u, d = (tall ? 1.2 : 1.0) * std::exp((1 - u) * std::log(2.0) + u * std::log(7.3));
    cam.world_from_optical = rd::Pose::scale_free_look({look.x + std::cos(az) * std::cos(el) * d, look.y + std::sin(az) * std::cos(el) * d, look.z + std::sin(el) * d}, look);

    const double over = t < kBack ? ease((t - kWipe) / kWipeFor) : 1 - ease((t - kBack) / kWipeFor);  // 0 = 트윈만, 1 = 원래 방만
    const int edge = side == "real" ? cam.width : side == "twin" ? 0 : static_cast<int>(over * cam.width);
    const auto with = [&](std::vector<rd::Instance> all, const srf_engine::msgs::Pose2D& pose) { mesh.add_instances(pose, {}, all); return all; };
    if (edge < cam.width) {
      // 면은 빛 없이, 로봇은 방처럼 비춘다: 따로 그려 깊이로 겹친다
      rd::render_camera(cam, map, flat, twin_frame, options), rd::render_camera(cam, with({}, robot), bright, robot_frame, options);
      for (std::size_t k = 0; k < robot_frame.depth_mm.size(); ++k)
        if (const auto a = robot_frame.depth_mm[k], b = twin_frame.depth_mm[k]; a != 0 && (b == 0 || a < b + 15)) for (int j = 0; j < 3; ++j) twin_frame.rgb[3 * k + j] = robot_frame.rgb[3 * k + j];
    }
    if (edge > 0) rd::render_camera(cam, with(real, real_robot), light, real_frame, options);
    std::vector<std::uint8_t> out(static_cast<std::size_t>(cam.width) * cam.height * 3);
    for (int y = 0; y < cam.height; ++y) for (int x = 0; x < cam.width; ++x) {
      const std::size_t k = (static_cast<std::size_t>(y) * cam.width + x) * 3;
      const bool line = edge > 0 && edge < cam.width && std::abs(x - edge) <= 1;
      for (int j = 0; j < 3; ++j) out[k + j] = line ? 255 : x < edge ? real_frame.rgb[k + j] : twin_frame.rgb[k + j];
    }
    std::fwrite(out.data(), 1, out.size(), stdout);
    if (mode != "video") break;
  }
}
