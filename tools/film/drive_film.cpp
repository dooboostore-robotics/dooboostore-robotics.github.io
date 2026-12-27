// 움직임 페이지의 주행 영상 셋: drive_dump · fly_dump 가 적은 것을 시뮬레이터 렌더러로 그린다. 점 = 로봇이 깊이 카메라로 쌓은 3D 지도, 길 · 자리는 앱이 낸 그대로
//   drive_film drive|planners|fly <기록 폴더> <로봇.urdf> <이름=폴더> <w> <h> video > raw.rgb        마지막 인자가 "2,8.5" 면 그 초의 그림만
#include <cstdio>
#include <cstdlib>
#include <map>
#include <sstream>

#include "dots.hpp"
#include "srf_simulator/render/gpu_renderer.hpp"
#include "srf_simulator/render/scene_source.hpp"
#include "srf_simulator/robot.hpp"
namespace sim = srf_simulator;
namespace rd = srf_simulator::render;
using P3 = std::array<double, 3>;
using Color = std::array<double, 3>;
const Color kMint{.30, .85, .73}, kCoral{1, .36, .24}, kWhite{.96, .96, .97}, kAmber{1, .70, .30}, kBlue{.42, .66, 1};
constexpr int kFps = 30;
constexpr double kFast = 3.0;  // 영상의 1 초 = 기록의 3 초

struct Pose { double t, x, y, yaw, z; };
struct Line { double t; std::vector<P3> at; };
struct File { double t; std::string name; };
static double smooth(double a, double b, double x) { x = std::clamp((x - a) / (b - a), 0., 1.); return x * x * (3 - 2 * x); }

int main(int argc, char** argv) {
  const std::string what = argv[1], dir = argv[2], mode = argv[7];
  const bool flies = what == "fly"; const auto spots = [&](std::istringstream& s) { std::vector<P3> out; for (P3 p{0, 0, .02}; s >> p[0] >> p[1] && (!flies || s >> p[2]);) out.push_back(p); return out; };  // 나는 것의 길에는 높이가 있다
  std::string last_costs;
  std::vector<Pose> poses; std::vector<Line> plans, goals; std::vector<File> clouds; std::vector<double> ends; std::map<std::string, Line> planners;
  { std::ifstream in(dir + "/log.txt");
    for (std::string line; std::getline(in, line);) {
      std::istringstream s(line.substr(1)); double t = 0;
      if (line[0] == 'N') { std::string id; s >> id; planners[id] = {0, spots(s)}; continue; }
      s >> t;
      if (line[0] == 'J') { Pose p{t, 0, 0, 0, 0}; s >> p.x >> p.y >> p.yaw; if (flies) s >> p.z; poses.push_back(p); }
      else if (line[0] == 'S') { std::string f; s >> f; clouds.push_back({t, dir + "/" + f}); }
      else if (line[0] == 'C') { std::string f; s >> f; last_costs = dir + "/" + f; }
      else if (line[0] == 'E') { std::string w; s >> w; if (w == "end") ends.push_back(t); }
      else if (line[0] == 'P' || line[0] == 'G') (line[0] == 'P' ? plans : goals).push_back({t, spots(s)});
    } }
  if (poses.empty() || goals.empty() || ends.size() < goals.size()) return std::fprintf(stderr, "%s: 기록이 모자라다\n", dir.c_str()), 1;
  for (std::size_t i = goals.size(); i-- > 0;) if (i < ends.size() && ends[i] - goals[i].t < 1) goals.erase(goals.begin() + std::ptrdiff_t(i)), ends.erase(ends.begin() + std::ptrdiff_t(i));  // 지도가 없을 때 준 것처럼 바로 끝난 목표
  const auto pose = [&](double t) {
    const auto next = std::lower_bound(poses.begin(), poses.end(), t, [](const Pose& p, double v) { return p.t < v; });
    if (next == poses.begin()) return *next; if (next == poses.end()) return poses.back();
    const auto &a = *(next - 1), &b = *next; const double u = (t - a.t) / std::max(1e-9, b.t - a.t);
    return Pose{t, a.x + u * (b.x - a.x), a.y + u * (b.y - a.y), a.yaw + u * std::remainder(b.yaw - a.yaw, 2 * M_PI), a.z + u * (b.z - a.z)};
  };
  const std::string package = argv[4]; const rd::RobotMesh mesh(argv[3], {{package.substr(0, package.find('=')), package.substr(package.find('=') + 1)}});
  const double lift = flies ? mesh.link_pose("base_link", {0, 0, 0}, {}).t.z : 0;  // 적은 높이는 base_link 의 것
  const auto dot = [](double x, double y, double z, double r, const Color& c, std::vector<sim::RobotVisual>& out) { sim::RobotVisual v; v.type = sim::RobotVisualType::Sphere; v.transform.translation = {x, y, z}; v.radius = r; v.color = c; v.emission = 1; out.push_back(v); };
  const auto line = [&](const std::vector<P3>& path, double share, double up, double r, const Color& c, std::vector<sim::RobotVisual>& out) {
    double total = 0; for (std::size_t i = 1; i < path.size(); ++i) total += std::hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]);
    double gone = 0, next = 0; const double step = r * .8;
    for (std::size_t i = 1; i < path.size(); ++i) { const auto &a = path[i - 1], &b = path[i]; const double d = std::hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); for (; next <= gone + d && next <= share * total; next += step) { const double u = d > 0 ? (next - gone) / d : 0; dot(a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]), a[2] + u * (b[2] - a[2]) + up, r, c, out); } gone += d; }
  };
  rd::Lighting light; light.key = 2.0F, light.fill = 1.2F, light.sky = {1.7F, 1.7F, 1.75F}, light.ground = {1.1F, 1.1F, 1.1F}, light.background = {0, 0, 0};
  rd::RenderOptions options; options.threads = 6, options.vignette = 0;
  rd::Camera cam; cam.width = std::stoi(argv[5]), cam.height = std::stoi(argv[6]), cam.far = 60; const bool tall = cam.height > cam.width; cam.set_fov(tall ? .72 : .95);
  rd::Frame frame; std::vector<Dot> cloud; int shown = -1; double grain = .0055;
  const auto put = [&](const Pose& at, bool robot, const rd::Vec3& look, double az, double el, double far, double cloud_t, const std::vector<sim::RobotVisual>& extra, double bright) {
    cam.world_from_optical = rd::Pose::scale_free_look({look.x + std::cos(az) * std::cos(el) * far, look.y + std::sin(az) * std::cos(el) * far, look.z + std::sin(el) * far}, look);
    std::vector<rd::Instance> all; rd::add_visual_instances(extra, -1, all); if (robot) { const auto first = all.size(); mesh.add_instances({at.x, at.y, at.yaw}, {}, all); for (auto i = first; i < all.size(); ++i) all[i].pose = rd::Pose::translation(0, 0, at.z - lift) * all[i].pose; }
    rd::render_camera(cam, all, light, frame, options);
    int now = -1; for (const auto& c : clouds) if (c.t <= cloud_t) ++now;
    if (now != shown && now >= 0) cloud = read_dots(clouds[std::size_t(shown = now)].name);
    splat(cam, cloud, grain, [&](const Dot& d) { return (!flies && d.at.z > 1.1 ? 0. : 1.) * bright * (what == "drive" && d.at.z < .03 ? .55 : 1.); }, frame);  // 바닥은 덜 밝게: 길이 보이게
    std::fwrite(frame.rgb.data(), 1, frame.rgb.size(), stdout);
  };
  const auto costs = [&](const std::string& file) {  // 2D 비용 지도를 rviz 와 같은 색의 점으로: 막힌 칸 자주 · 몸이 닿는 칸 하늘 · 가까울수록 붉게
    std::ifstream in(file, std::ios::binary); double head[5]{}; in.read(reinterpret_cast<char*>(head), sizeof head); const int w = int(head[0]), h = int(head[1]); std::vector<std::int8_t> cell(std::size_t(w) * h); in.read(reinterpret_cast<char*>(cell.data()), std::streamsize(cell.size()));
    std::vector<Dot> out;
    for (int y = 0; y < h; ++y) for (int x = 0; x < w; ++x) { const float v = cell[std::size_t(y) * w + x]; if (v < 0) continue; const float u = v / 98, k = .35F + .5F * u; out.push_back({{head[3] + (x + .5) * head[2], head[4] + (y + .5) * head[2], 0}, v >= 100 ? std::array<float, 3>{204, 60, 204} : v >= 99 ? std::array<float, 3>{40, 190, 190} : v > 0 ? std::array<float, 3>{230 * u * k + 20, 10, 210 * (1 - u) * k + 40} : std::array<float, 3>{46, 48, 54}}); }
    return out;
  };
  const auto film = [&](double seconds, const auto& one) {
    std::fprintf(stderr, "영상 %.1f s\n", seconds);
    if (mode == "video") for (int f = 0; f < int(seconds * kFps); ++f) one(double(f) / kFps);
    else { std::istringstream s(mode); for (std::string v; std::getline(s, v, ',');) one(std::stod(v)); }
  };

  if (what == "drive") {  // 갈 곳을 하나씩 받아 간다. 지도는 가면서 는다. 목표에 닿은 뒤의 쉬는 시간은 없다
    const double from = goals.front().t, to = ends[std::min<std::size_t>(ends.size(), argc > 8 ? std::size_t(std::stoi(argv[8])) : 2) - 1], seconds = (to - from) / kFast + 1.2;
    film(seconds, [&](double t) {
      const double now = std::min(to, from + std::max(0., t - .4) * kFast); const auto at = pose(now); std::vector<sim::RobotVisual> extra;
      const Line* goal = nullptr; for (const auto& g : goals) if (g.t <= now + .01 && g.t < to - .01) goal = &g;
      const Line* plan = nullptr; for (const auto& p : plans) if (p.t <= now + .3 && p.t >= goal->t) plan = &p;
      if (plan && plan->at.size() > 1) { std::size_t near = 0; double best = 1e9; for (std::size_t i = 0; i < plan->at.size(); ++i) if (const double d = std::hypot(plan->at[i][0] - at.x, plan->at[i][1] - at.y); d < best) best = d, near = i; line({plan->at.begin() + std::ptrdiff_t(near), plan->at.end()}, 1, 0, .013, kMint, extra); }
      dot(goal->at[0][0], goal->at[0][1], .05, .045, kWhite, extra);
      const double w = t / seconds;
      put(at, true, {1.45 + .25 * (at.x - 1.45), .45 + .25 * (at.y - .45), .1}, -2.15 + .75 * w, tall ? .95 : .82, tall ? 6.0 : 4.7, now, extra, smooth(0, .4, t));
    });
  } else if (flies) {  // 넘고, 창문으로, 밑으로
    const double from = goals.front().t, to = ends.front(), seconds = (to - from) / kFast + 1.8; grain = .013;
    film(seconds, [&](double t) {
      const double now = std::clamp(from + (t - 1.) * kFast, from, to); const auto at = pose(now); std::vector<sim::RobotVisual> extra;
      const Line* plan = nullptr; for (const auto& p : plans) if (p.at.size() > 1 && p.t <= from + 1.5) { plan = &p; break; }  // 처음 짠 길
      if (plan) line(plan->at, smooth(0, .9, t), 0, .022, kMint, extra);
      const auto& g = goals.front().at[0]; dot(g[0], g[1], g[2], .08, kWhite, extra);
      const double w = t / seconds; put(at, true, {tall ? std::clamp(at.x + .9, 2.4, 9.2) : 5.0, 1.5, 1.15}, -2.22 + .42 * w, .48, tall ? 7.4 : 11.2, 0, extra, smooth(0, .4, t));
    });
  } else {  // 같은 두 자리를 계획기 넷이. 2D: 위에서 본 비용 지도
    const std::vector<std::pair<std::string, Color>> four{{"GridBased", kAmber}, {"Theta", kBlue}, {"Smac2D", kCoral}, {"SmacHybrid", kMint}};
    cloud = costs(last_costs), grain = .017;
    film(6.4, [&](double t) {
      std::vector<sim::RobotVisual> extra; int i = 0;
      for (const auto& [id, color] : four) { line(planners.at(id).at, smooth(.4 + .9 * i, 1.5 + .9 * i, t), .01 + .012 * i, .014, color, extra); ++i; }
      const auto& path = planners.at("GridBased").at; dot(path.back()[0], path.back()[1], .06, .05, kWhite, extra);
      put({0, path.front()[0], path.front()[1], std::atan2(path[20][1] - path[0][1], path[20][0] - path[0][0]), 0}, true, {1.5, .5, 0}, -M_PI / 2 + .10 * (t / 6.4 - .5), 1.35, tall ? 6.3 : 6.6, -1, extra, 1);
    });
  }
}
