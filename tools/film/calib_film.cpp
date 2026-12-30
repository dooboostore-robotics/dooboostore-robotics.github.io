// 트윈 영상 앞부분: twin-meter 가 방을 돌기 전에 로봇의 몸을 재는 단계 (examples/twin 의 16 단계 가운데 상자 · 달리기 · 기울이기 · 빨리 돌기).
//   calib_film <configs/app.yaml> <원래 방.yaml> <true.log> <w> <h> video|<초> > raw.rgb
// 달리기 · 돌기의 자리는 그 실행의 기록 (true.log: 시각 x y 방향) 그대로. 상자의 자리는 지침의 거리 (0.5 · 1.5 · 1.0 m), 기울이기는 hands.hpp 의 단추와 같은 각 (17°) 으로 다시 그린다.
// 청록 선 = 카메라의 렌즈에서 종이의 네 귀, 바닥의 청록 선 = 두 바퀴가 지나간 자리
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <fstream>
#include <sstream>
#include <string>
#include <vector>

#include "engine/robot_app.hpp"
#include "srf_simulator/config/world_config.hpp"
#include "srf_simulator/render/gpu_renderer.hpp"
#include "srf_simulator/render/scene_source.hpp"
#include "srf_simulator/robots/wheeled_robot.hpp"
#include "srf_simulator/world.hpp"

namespace sim = srf_simulator;
namespace rd = srf_simulator::render;
using Row = std::array<double, 4>;
struct Part { double from, to, began, ended; };  // 영상의 초 → 기록의 초
static const std::vector<Part> kDrive{{3.8, 5.2, 26.05, 32.69}, {5.2, 6.8, 32.74, 40.85}, {6.8, 8.8, 40.89, 59.59}, {12.4, 14.0, 107.84, 113.19}};
constexpr double kTilt = 9.0, kEach = .85, kEnd = 14.0, kLean = 17 * M_PI / 180;

static Row at(const std::vector<Row>& all, double t) {
  const auto next = std::lower_bound(all.begin(), all.end(), t, [](const Row& r, double v) { return r[0] < v; });
  if (next == all.begin()) return all.front();
  if (next == all.end()) return all.back();
  const Row &a = *(next - 1), &b = *next; const double u = (t - a[0]) / std::max(1e-9, b[0] - a[0]);
  return {t, a[1] + u * (b[1] - a[1]), a[2] + u * (b[2] - a[2]), a[3] + u * std::remainder(b[3] - a[3], 2 * M_PI)};
}
static double ease(double u) { u = std::clamp(u, 0., 1.); return u * u * (3 - 2 * u); }

// 화면 위의 선 (가장자리를 부드럽게). 3D 의 두 점을 카메라로 옮겨 긋는다
static void line(rd::Frame& f, const rd::Camera& cam, const rd::Vec3& a, const rd::Vec3& b, double alpha, double wide) {
  const auto eye = cam.world_from_optical.inverse(); const auto p = eye.apply(a), q = eye.apply(b);
  if (p.z < .05 || q.z < .05) return;
  const double x0 = cam.cx + cam.fx * p.x / p.z, y0 = cam.cy + cam.fy * p.y / p.z, x1 = cam.cx + cam.fx * q.x / q.z, y1 = cam.cy + cam.fy * q.y / q.z;
  const double dx = x1 - x0, dy = y1 - y0, n = std::max(1e-9, dx * dx + dy * dy);
  for (int y = std::max(0., std::min(y0, y1) - wide - 1); y <= std::min<double>(f.height - 1, std::max(y0, y1) + wide + 1); ++y)
    for (int x = std::max(0., std::min(x0, x1) - wide - 1); x <= std::min<double>(f.width - 1, std::max(x0, x1) + wide + 1); ++x) {
      const double u = std::clamp(((x - x0) * dx + (y - y0) * dy) / n, 0., 1.), far = std::hypot(x - x0 - u * dx, y - y0 - u * dy), k = alpha * std::clamp(wide / 2 + .5 - far, 0., 1.);
      if (k <= 0) continue;
      constexpr double c[] = {111, 214, 194}; auto* o = &f.rgb[3 * (static_cast<std::size_t>(y) * f.width + x)];
      for (int j = 0; j < 3; ++j) o[j] = static_cast<std::uint8_t>(o[j] + k * (c[j] - o[j]));
    }
}

int main(int argc, char** argv) {
  const std::string mode = argv[6];
  std::vector<Row> log; { std::ifstream in(argv[3]); std::string l; while (std::getline(in, l)) { std::istringstream s(l); Row r; if (s >> r[0] >> r[1] >> r[2] >> r[3]) log.push_back(r); } }
  if (log.empty()) return std::fprintf(stderr, "기록이 없다\n"), 1;
  const auto config = srf_engine::AppConfig::load(argv[1]);
  const auto packages = sim::with_simulator_package(config.packages());
  sim::World room(sim::WorldConfig::load(argv[2], packages), [](const sim::ObjectConfig& body, const sim::RobotConfig& robot) { return std::make_unique<sim::robots::WheeledRobot>(body, robot); }); room.step(.002);
  auto* box = room.find("a4_box"); auto* body = room.find("turtlebot");
  if (!box || !body) return std::fprintf(stderr, "방에 상자나 로봇이 없다\n"), 1;
  const rd::RobotMesh mesh(twin_test::read_robot_urdf(config), *srf_engine::resolve_package_uri(packages, "package://multi_control_description/urdf"), packages);
  rd::Lighting light; light.key = .62F, light.fill = .18F, light.sky = {.66F, .66F, .68F}, light.ground = {.44F, .43F, .42F}, light.background = {0, 0, 0};
  rd::Lighting bright = light; bright.key = 1.5F, bright.fill = .6F, bright.sky = {1.5F, 1.5F, 1.55F}, bright.ground = {1.F, 1.F, 1.F};
  rd::RenderOptions options; options.threads = 6, options.vignette = 0;
  rd::Camera cam; cam.width = std::stoi(argv[4]), cam.height = std::stoi(argv[5]); const bool tall = cam.height > cam.width; cam.set_fov(tall ? .8 : 1.0), cam.far = 60;
  const double wide = cam.width / (tall ? 220. : 420.);

  rd::Frame frame, own_frame;
  for (int f = 0; f < static_cast<int>(kEnd * 30); ++f) {
    const double t = f / 30.0;
    if (mode != "video" && t + 1e-6 < std::stod(mode)) continue;
    // 로봇
    Row now = at(log, 24); const Part* part = nullptr;
    for (const auto& p : kDrive) if (t >= p.from && t < p.to) part = &p;
    if (part) now = at(log, part->began + (part->ended - part->began) * (t - part->from) / (part->to - part->from));
    else if (t >= kTilt - .2) now = {0, .55, .6, 0};
    else if (t >= 8.8) now = at(log, 59.59);
    const srf_engine::msgs::Pose2D robot{now[1], now[2], now[3]};
    std::vector<rd::Instance> own; mesh.add_instances(robot, {}, own);
    if (t >= kTilt && t < kTilt + 4 * kEach) {  // 앞 · 왼쪽 · 뒤 · 오른쪽: 가장 낮은 곳이 바닥에 닿게
      const int k = static_cast<int>((t - kTilt) / kEach); const double u = (t - kTilt) / kEach - k, a = kLean * ease(std::min(u, 1 - u) * 3.2);
      const auto lean = rd::Pose::rpy({0, 0, 0}, {k == 1 ? -a : k == 3 ? a : 0, k == 0 ? a : k == 2 ? -a : 0, 0});
      const auto base = rd::Pose::translation(robot.x, robot.y, 0) * rd::Pose::yaw(robot.theta);
      double low = 0; const auto tilt = base * lean * base.inverse();
      for (auto& i : own) { i.pose = tilt * i.pose; if (i.mesh) for (const auto& tri : i.mesh->positions) for (const auto& v : tri) low = std::min(low, static_cast<double>(i.pose.apply({v.x, v.y, v.z}).z)); }
      for (auto& i : own) i.pose = rd::Pose::translation(0, 0, -low) * i.pose;
    }
    // 상자: 렌즈 (0.076 + 0.02) 에서 0.5 → 1.5 → 1.0 m
    const double d = t < 1.3 ? .5 : t < 2.5 ? .5 + ease((t - 1.1) / .8) * 1.0 : 1.5 - ease((t - 2.5) / .7) * .5;
    box->pose.x = .096 + d, box->pose.y = .03, box->pose.theta = 0;
    if (t >= 8.8) box->pose.x = 1.7, box->pose.y = .6;
    body->pose = {50, 50, 0};  // 로봇은 따로 그린다
    // 카메라
    rd::Vec3 look; double az, el, far;
    if (t < 3.8) look = {.78, .05, .1}, az = -2.0 + .16 * t / 3.8, el = .34, far = 2.05;
    else if (t < 8.8) look = {-.05, .02, .06}, az = -2.5 + .10 * (t - 3.8), el = .62, far = 1.75;
    else look = {.55, .6, .1}, az = -2.2 + .10 * (t - 8.8), el = .28, far = .95;
    if (tall) { if (t < 3.8) look.x = .7, az = -2.75 + .14 * t / 3.8, el = .62, far = 2.15; else if (t < 8.8) far = 1.9; else far = 1.05; }  // 벽 밖으로 나가지 않게
    cam.world_from_optical = rd::Pose::scale_free_look({look.x + std::cos(az) * std::cos(el) * far, look.y + std::sin(az) * std::cos(el) * far, look.z + std::sin(el) * far}, look);
    std::vector<rd::Instance> all; rd::add_basic_world_instances(room, all);
    std::erase_if(all, [](const rd::Instance& i) { if (i.pose.t.x > 20) return true; if (!i.mesh) return false; float wide = 0; for (const auto& tri : i.mesh->positions) for (const auto& v : tri) wide = std::max({wide, std::abs(v.x), std::abs(v.y)}); return wide > 8; });
    rd::render_camera(cam, all, light, frame, options);
    // 바퀴 자국은 로봇 아래에
    if (part && t < 8.8)
      for (const double side : {.144, -.144}) { rd::Vec3 last{}; bool have = false;
        for (double s = 26.05, end = part->began + (part->ended - part->began) * (t - part->from) / (part->to - part->from); s <= end; s += .12) { const Row r = at(log, s); const rd::Vec3 p{r[1] - side * std::sin(r[3]), r[2] + side * std::cos(r[3]), .003}; if (have) line(frame, cam, last, p, .9, wide); last = p, have = true; } }
    all.insert(all.end(), own.begin(), own.end());
    rd::render_camera(cam, own, bright, own_frame, options);
    for (std::size_t k = 0; k < own_frame.depth_mm.size(); ++k)
      if (const auto a = own_frame.depth_mm[k], b = frame.depth_mm[k]; a != 0 && (b == 0 || a < b + 15)) for (int j = 0; j < 3; ++j) frame.rgb[3 * k + j] = own_frame.rgb[3 * k + j];
    if (t < 3.6) for (const double y : {-.105, .105}) for (const double z : {0., .297}) line(frame, cam, {.098, .02, .103}, {box->pose.x, box->pose.y + y, z}, .85, wide * .8);
    std::fwrite(frame.rgb.data(), 1, frame.rgb.size(), stdout);
    if (mode != "video") break;
  }
}
