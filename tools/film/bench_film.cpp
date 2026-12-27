// MoveIt 페이지의 영상 셋: bench_dump 가 적은 것을 시뮬레이터 렌더러로 그린다. 관절 · 3D 지도 · 길은 앱이 낸 그대로이고, 여기서는 빨리 감고 자르기만 한다
//   bench_film look|planners <기록 폴더> <로봇.urdf> <작업대.yaml> <seed> <w> <h> video > raw.rgb        마지막 인자가 "2,8.5" 면 그 초의 그림만
//   bench_film policies      <기록 폴더> <로봇.urdf> - 0 <w> <h> video > raw.rgb
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <functional>
#include <map>
#include <sstream>
#include <string>
#include <vector>

#include "dots.hpp"
#include "srf_simulator/config/world_config.hpp"
#include "srf_simulator/render/gpu_renderer.hpp"
#include "srf_simulator/render/scene_source.hpp"
#include "srf_simulator/robot.hpp"
#include "srf_simulator/world.hpp"

namespace sim = srf_simulator;
namespace rd = srf_simulator::render;
using P3 = std::array<double, 3>;
using Color = std::array<double, 3>;
const Color kMint{.30, .85, .73}, kCoral{1, .36, .24}, kWhite{.96, .96, .97}, kAmber{1, .70, .30}, kBlue{.42, .66, 1};
constexpr int kFps = 30;
constexpr double kFast = 3.0;  // 영상의 1 초 = 기록의 3 초. 시뮬레이터를 빨리 감지 않고 여기서 감는다

struct Joint { double t; std::array<double, 5> q; };
struct Event { double t; std::string what; };
struct Line { double t; std::vector<P3> at; };
struct Cloud { double t; std::string file; };
struct Log { std::vector<Joint> joints; std::vector<Event> events; std::vector<Line> paths, goals; std::vector<Cloud> clouds; };

static Log read(const std::string& dir) {
  Log log;
  std::ifstream in(dir + "/log.txt");
  for (std::string line; std::getline(in, line);) {
    std::istringstream s(line.substr(1));
    double t; s >> t;
    if (line[0] == 'J') { Joint j{t, {}}; for (auto& q : j.q) s >> q; log.joints.push_back(j); }
    else if (line[0] == 'S') { std::string f; s >> f; log.clouds.push_back({t, dir + "/" + f}); }
    else if (line[0] == 'E') log.events.push_back({t, line.substr(line.find(' ', 2) + 1)});
    else { Line l{t, {}}; for (P3 p; s >> p[0] >> p[1] >> p[2];) l.at.push_back(p); (line[0] == 'P' ? log.paths : log.goals).push_back(l); }
  }
  if (log.joints.empty()) std::fprintf(stderr, "%s: 기록이 없다\n", dir.c_str()), std::exit(1);
  return log;
}
static double when(const Log& log, const std::string& start, double after = 0) {
  for (const auto& e : log.events) if (e.t >= after && e.what.rfind(start, 0) == 0) return e.t;
  std::fprintf(stderr, "기록에 없다: %s\n", start.c_str()), std::exit(1);
}
static const Line* near(const std::vector<Line>& all, double from, double to) { for (const auto& l : all) if (l.t >= from && l.t <= to) return &l; return nullptr; }
static double smooth(double a, double b, double x) { x = std::clamp((x - a) / (b - a), 0., 1.); return x * x * (3 - 2 * x); }

int main(int argc, char** argv) {
  const std::string what = argv[1], mode = argv[8];
  const Log log = read(argv[2]);
  const int width = std::stoi(argv[6]), height = std::stoi(argv[7]); const bool tall = height > width;
  rd::RobotMesh mesh{std::string(argv[3])}; mesh.hide_link("end_effector_link");
  const auto named = [](const std::array<double, 5>& q) { return std::map<std::string, double>{{"joint1", q[0]}, {"joint2", q[1]}, {"joint3", q[2]}, {"joint4", q[3]}, {"gripper_left_joint", q[4]}, {"gripper_right_joint", q[4]}}; };
  const auto from_base = mesh.link_pose("base_link", {0, 0, 0}, named({}));
  const auto world = [&](const P3& p) { const auto w = from_base.apply({p[0], p[1], p[2]}); return P3{w.x, w.y, w.z}; };
  const auto pose = [&](double t) {
    auto next = std::lower_bound(log.joints.begin(), log.joints.end(), t, [](const Joint& j, double v) { return j.t < v; });
    if (next == log.joints.begin()) return next->q;
    if (next == log.joints.end()) return log.joints.back().q;
    const auto &a = *(next - 1), &b = *next; const double u = (t - a.t) / std::max(1e-9, b.t - a.t);
    std::array<double, 5> q; for (std::size_t i = 0; i < 5; ++i) q[i] = a.q[i] + u * (b.q[i] - a.q[i]); return q;
  };
  const auto tip = [&](double t) { const auto p = mesh.link_pose("end_effector_link", {0, 0, 0}, named(pose(t))).t; return P3{p.x, p.y, p.z}; };
  const auto ball = [](const P3& p, double r, const Color& c, std::vector<sim::RobotVisual>& out) { sim::RobotVisual v; v.type = sim::RobotVisualType::Sphere; v.transform.translation = {p[0], p[1], p[2]}; v.radius = r; v.color = c; v.emission = 1; out.push_back(v); };
  const auto line = [&](const std::vector<P3>& path, double share, const Color& c, double r, std::vector<sim::RobotVisual>& out) {  // 손끝이 갈 길을 고른 간격의 점으로
    double total = 0; for (std::size_t i = 1; i < path.size(); ++i) total += std::hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]);
    double gone = 0, next = 0;
    for (std::size_t i = 1; i < path.size(); ++i) {
      const auto &a = path[i - 1], &b = path[i]; const double d = std::hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      for (; next <= gone + d && next <= share * total; next += .0024) { const double u = d > 0 ? (next - gone) / d : 0; ball(world({a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]), a[2] + u * (b[2] - a[2])}), r, c, out); }
      gone += d;
    }
  };

  // 진짜 물건 (계획기 견주기에서만): 방 · 책상 · 팔은 빼고
  std::vector<rd::Instance> things;
  if (what == "planners") {
    auto config = sim::WorldConfig::load(argv[4], sim::with_simulator_package({{"manipulator_description", std::string(argv[3]).substr(0, std::string(argv[3]).rfind("/urdf/"))}}));
    config.seed = sim::Seed{static_cast<unsigned>(std::stoi(argv[5]))};
    config.robots.clear(), std::erase_if(config.objects, [](const auto& o) { return o.name == "room" || o.name == "arm"; });
    sim::World bench(config); bench.step(.002);
    rd::add_basic_world_instances(bench, things);
    std::erase_if(things, [](const rd::Instance& i) { if (!i.mesh) return false; float far = 0; for (const auto& t : i.mesh->positions) for (const auto& v : t) far = std::max({far, std::abs(v.x), std::abs(v.y)}); return far > 2; });  // 끝없는 바닥
  }

  rd::Lighting light; light.key = 2.4F, light.fill = 2.2F, light.sky = {1.5F, 1.53F, 1.6F}, light.ground = {.9F, .9F, .9F}, light.background = {0, 0, 0};
  rd::RenderOptions options; options.threads = 6, options.vignette = 0;
  struct Panel { int x, y, w, h; };
  std::vector<std::uint8_t> canvas(std::size_t(width) * height * 3);
  struct View { double azimuth, elevation, distance, fov; rd::Vec3 look; };
  const auto draw = [&](const Panel& panel, const View& view, double t, const std::vector<sim::RobotVisual>& extra, const std::vector<Dot>* cloud, double cloud_light) {
    rd::Camera cam; cam.width = panel.w, cam.height = panel.h, cam.far = 20, cam.set_fov(view.fov);
    const rd::Vec3 eye{view.look.x + std::cos(view.azimuth) * std::cos(view.elevation) * view.distance, view.look.y + std::sin(view.azimuth) * std::cos(view.elevation) * view.distance, view.look.z + std::sin(view.elevation) * view.distance};
    cam.world_from_optical = rd::Pose::scale_free_look(eye, view.look);
    std::vector<rd::Instance> all = things; mesh.add_instances({0, 0, 0}, named(pose(t)), all); rd::add_visual_instances(extra, -1, all);
    static rd::Frame frame; rd::render_camera(cam, all, light, frame, options);
    if (cloud) splat(cam, *cloud, .0024, [&](const Dot& d) { return (1 - smooth(.30, .74, std::hypot(d.at.x - .12, d.at.y))) * cloud_light; }, frame);  // 가장자리로 갈수록 바탕에 녹는다
    for (int y = 0; y < panel.h; ++y) std::copy_n(frame.rgb.begin() + std::ptrdiff_t(y) * panel.w * 3, panel.w * 3, canvas.begin() + (std::ptrdiff_t(panel.y + y) * width + panel.x) * 3);
  };
  const auto film = [&](double seconds, const std::function<void(double)>& frame) {
    std::fprintf(stderr, "영상 %.1f s\n", seconds);
    const auto put = [&](double t) { std::fill(canvas.begin(), canvas.end(), 0); frame(t); std::fwrite(canvas.data(), 1, canvas.size(), stdout); };
    if (mode == "video") for (int f = 0; f < int(seconds * kFps); ++f) put(double(f) / kFps);
    else { std::istringstream s(mode); for (std::string v; std::getline(s, v, ',');) put(std::stod(v)); }
  };

  if (what == "look") {  // 둘러보기 (빨리 감기) → 그 지도로 세 곳을 다닌다
    constexpr double kLook = 3.4;
    const double from = when(log, "look"), to = when(log, "looked");
    struct Leg { double at, plan, go, done; const Line *path, *goal; };
    std::vector<Leg> legs; double at = kLook + .4;
    for (const char* name : {"traj_opt_right", "traj_opt_high", "traj_opt_left"}) {
      const std::string n = name; const double ask = when(log, "ask " + n), go = when(log, "go " + n, ask), done = when(log, "done " + n, go);
      const auto* path = near(log.paths, ask, go + .01); legs.push_back({at, path->t, go, done, path, near(log.goals, ask - .5, go)}); at += .45 + (done - go) / kFast + .25;
    }
    int shown = -1; std::vector<Dot> cloud;
    film(at + .4, [&](double t) {
      double log_t = t < kLook ? from + (to - from) * t / kLook : to; std::vector<sim::RobotVisual> extra;
      for (const auto& leg : legs) if (t >= leg.at) {
        log_t = std::clamp(leg.go + (t - leg.at - .45) * kFast, leg.go, leg.done);
        extra.clear(); line(leg.path->at, smooth(0, .4, t - leg.at), kMint, .0030, extra); if (leg.goal) ball(world(leg.goal->at[0]), .0095, kWhite, extra);
      }
      int now = -1; for (const auto& c : log.clouds) if (c.t <= log_t) ++now;
      if (now != shown && now >= 0) cloud = read_dots(log.clouds[std::size_t(shown = now)].file);
      const double w = smooth(kLook - .9, kLook + .9, t);
      draw({0, 0, width, height}, {.75 - 1.05 * t / at, .62 - .10 * w, (tall ? 1.75 : 1.42) - .22 * w, tall ? .62 : .84, {.13, 0, tall ? .09 : .11}}, log_t, extra, &cloud, smooth(0, .6, t));
    });
  } else if (what == "planners") {  // 같은 목표를 셋이 나란히: 지도를 안 보고 곧게 · RRTConnect · TrajOpt
    struct One { Color color; double go, done; const Line* path; };
    std::vector<One> three; double longest = 0; const Line* goal = nullptr;
    for (const auto& [name, color] : std::vector<std::pair<std::string, Color>>{{"straight_blind", kCoral}, {"rrt_connect", kBlue}, {"traj_opt", kMint}}) {
      const double ask = when(log, "ask " + name), go = when(log, "go " + name, ask), done = when(log, "done " + name, go);
      goal = near(log.goals, ask - .5, go), longest = std::max(longest, done - go), three.push_back({color, go, done, near(log.paths, ask, go + .01)});
    }
    film(.8 + longest / kFast + 1.4, [&](double t) {
      for (std::size_t i = 0; i < 3; ++i) {
        const auto& o = three[i]; std::vector<sim::RobotVisual> extra; ball(world(goal->at[0]), .010, kWhite, extra), line(o.path->at, smooth(.1, .7, t), o.color, .0034, extra);
        const int w = tall ? width : width / 3, h = tall ? height / 3 : height;
        draw({tall ? 0 : int(i) * w, tall ? int(i) * h : 0, w, h}, {1.12 - .22 * t / (2.2 + longest / kFast), .56, tall ? 1.0 : 1.05, tall ? .92 : .56, {.12, .03, tall ? .13 : .13}}, std::clamp(o.go + (t - .8) * kFast, o.go, o.done), extra, nullptr, 0);
      }
    });
  } else {  // 같은 목표 넷을 MoveIt → fast → gentle. 옆의 과녁: 손끝이 목표에서 벗어난 거리 (제 크기의 비율 그대로, 고리 = 5 mm · 10 mm)
    constexpr double kEach = 1.1; constexpr std::size_t kGoals = 4; const std::array<Color, 3> colors{kAmber, kCoral, kMint};
    struct Goal { double t, end; P3 at; std::size_t who; }; std::vector<Goal> runs; std::vector<double> starts;
    for (const auto& e : log.events) if (e.what.rfind("policy ", 0) == 0) starts.push_back(e.t);
    for (std::size_t k = 0; k < 3; ++k) { std::size_t n = 0; for (const auto& g : log.goals) if (g.t >= starts.at(k) && n < kGoals) runs.push_back({g.t, when(log, "end ", g.t + .05), world(g.at[0]), k}), ++n; }
    const int side = tall ? height / 2 : width / 2; const double cx = tall ? width / 2. : width * .72, cy = tall ? height * .74 : height / 2., mm = side * (tall ? .034 : .030);
    const auto ring = [&](double x, double y, double r, double wide, const Color& c, double light) {  // wide 0 = 속을 채운다
      for (int v = std::max(0, int(y - r - 2)); v <= std::min(height - 1, int(y + r + 2)); ++v) for (int u = std::max(0, int(x - r - 2)); u <= std::min(width - 1, int(x + r + 2)); ++u) {
        const double d = std::hypot(u - x, v - y), cover = wide > 0 ? wide / 2 + .5 - std::abs(d - r) : r + .5 - d, a = std::clamp(cover, 0., 1.) * light;
        if (a > 0) for (int k = 0; k < 3; ++k) { auto& p = canvas[3 * (std::size_t(v) * width + u) + k]; p = std::uint8_t(p * (1 - a) + 255 * c[k] * a); }
      }
    };
    const auto dart = [&](const Goal& g, double t) {  // 방향은 옆에서 본 것 (y · z), 거리는 3D 그대로
      const auto p = tip(t); const double y = p[1] - g.at[1], z = p[2] - g.at[2], flat = std::max(1e-9, std::hypot(y, z)), far = 1e3 * std::hypot(p[0] - g.at[0], y, z); return std::array<double, 3>{cx + y / flat * far * mm, cy - z / flat * far * mm, far};
    };
    film(double(runs.size()) * kEach + 1.4, [&](double t) {
      const std::size_t i = std::min(runs.size() - 1, std::size_t(t / kEach)); const auto& g = runs[i]; const double u = t - double(i) * kEach, now = std::min(g.end, g.t + u * kFast);
      std::vector<sim::RobotVisual> extra; ball(g.at, .011, kWhite, extra); for (double s = std::max(g.t, now - 1.8); s < now; s += .010) ball(tip(s), .0032, colors[g.who], extra);
      draw(tall ? Panel{0, 0, width, height / 2} : Panel{0, 0, width / 2, height}, {.55, .34, .86, tall ? .92 : .66, {.08, 0, .17}}, now, extra, nullptr, 0);
      ring(cx, cy, 10 * mm, 2, kWhite, .28), ring(cx, cy, 5 * mm, 2.5, kWhite, .6), ring(cx, cy, 4, 0, kWhite, .9);
      for (std::size_t k = 0; k <= i; ++k) { const bool landed = k < i || u > kEach - .12; const auto d = dart(runs[k], landed ? runs[k].end : now); if (d[2] < 15) ring(d[0], d[1], side * .0165, 0, colors[runs[k].who], landed ? 1 : .55); }
    });
  }
  return 0;
}
