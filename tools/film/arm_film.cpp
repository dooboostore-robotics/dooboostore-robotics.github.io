// 팔 영상 (srf-manipulation): 앞 = 끄는 목표를 arm_servo 노드가 따라간다 · 뒤 = 같은 두 자세 사이를 CartesianPlanner (지도 없음) 와 TrajOptPlanner (막힌 칸을 안다) 로
//   arm_film <로봇.urdf> <로봇.srdf> <이름=폴더,…> <w> <h> video > raw.rgb       마지막 인자가 "2,8.5" 면 그 초의 그림만
//   물체의 자리는 계획기에 그대로 준다 (카메라로 본 것이 아니다). 관절값은 노드 · 계획기가 낸 그대로이고, 닿는 자리도 몸의 충돌 모양으로 잰 것
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <fstream>
#include <functional>
#include <memory>
#include <sstream>
#include <string>
#include <vector>
#include "srf_engine/context.hpp"
#include "srf_engine/math.hpp"
#include "srf_engine/time/time.hpp"
#include "srf_manipulation/nodes/arm_servo_node.hpp"
#include "srf_manipulation/planners/planner_manager.hpp"
#include "srf_manipulation/planning_scene.hpp"
#include "srf_simulator/render/gpu_renderer.hpp"
#include "srf_simulator/render/scene_source.hpp"
namespace sim = srf_simulator; namespace rd = sim::render; namespace manip = srf_manipulation; namespace msgs = srf_engine::msgs;
using Joints = std::array<double, 4>; using P3 = std::array<double, 3>; using Color = std::array<double, 3>;
const std::vector<std::string> kNames{"joint1", "joint2", "joint3", "joint4"};
constexpr Joints kLower{-M_PI, -M_PI, -M_PI, -1.79}, kUpper{M_PI, M_PI, M_PI, 2.04};  // tests/arm-planning 과 같게
const Color kMint{.30, .85, .73}, kCoral{1, .36, .24}, kWhite{.96, .96, .97};
std::string text(const std::string& f) { std::stringstream s; s << std::ifstream(f).rdbuf(); return s.str(); }
struct Block { P3 at, size; };
sim::RobotVisual ball(const P3& p, double r, const Color& c, double glow = 1) { sim::RobotVisual v; v.type = sim::RobotVisualType::Sphere; v.transform.translation = {p[0], p[1], p[2]}; v.radius = r; v.color = c; v.emission = glow; return v; }
struct Shot { Joints q{}; std::vector<sim::RobotVisual> extra; double boxes = 0, flash = 0; };
double smooth(double a, double b, double x) { x = std::clamp((x - a) / (b - a), 0., 1.); return x * x * (3 - 2 * x); }

int main(int argc, char** argv) {
  const std::string urdf = argv[1], srdf = argv[2], mode = argv[6]; std::map<std::string, std::string> packages;
  { std::istringstream s(argv[3]); for (std::string v; std::getline(s, v, ',');) packages[v.substr(0, v.find('='))] = v.substr(v.find('=') + 1); }
  const auto robot = srf_engine::parse_urdf(text(urdf)); std::string error, warnings;
  const auto body = std::make_shared<const manip::RobotBody>(robot, packages, text(srdf), kNames, warnings, manip::SelfPadding{0.004, {{{"link4", "wrist_bracket"}, 0.0}}});
  auto made = manip::ArmChain::from_urdf(robot, "base_link", "end_effector_link", kNames, error); if (!made) { std::fprintf(stderr, "%s\n", error.c_str()); return 1; }
  auto chain = *made; chain.lower = kLower; chain.upper = kUpper;
  auto clock = std::make_shared<srf_engine::SimulatedTimeSource>(0.0); srf_engine::Context::Options o; o.time_source = clock; o.executor_threads = 0; srf_engine::Context context(o); srf_engine::Node io(context, "io");
  rd::RobotMesh mesh{urdf}; mesh.hide_link("end_effector_link");
  const auto named = [](const Joints& q) { return std::map<std::string, double>{{"joint1", q[0]}, {"joint2", q[1]}, {"joint3", q[2]}, {"joint4", q[3]}, {"gripper_left_joint", .01}, {"gripper_right_joint", .01}, {"wheel_left_joint", 0}, {"wheel_right_joint", 0}}; };
  const auto from_base = mesh.link_pose("base_link", {0, 0, 0}, named({}));
  const auto world_tip = [&](const Joints& q) { const auto p = chain.tcp(q); const auto w = from_base.apply({p.x, p.y, p.z}); return P3{w.x, w.y, w.z}; };
  const auto to_base = from_base.inverse(); const auto reach = [&](const P3& at, double pitch, const Joints& seed) { const auto p = to_base.apply({at[0], at[1], at[2]}); Joints q{}; if (!chain.ik({p.x, p.y, p.z}, pitch, seed, q, error)) { std::fprintf(stderr, "ik %.3f %.3f %.3f: %s\n", at[0], at[1], at[2], error.c_str()); std::exit(1); } return q; };
  std::vector<Shot> film; const auto trail = [&](const std::vector<P3>& p, std::size_t from, const Color& c, double r, std::vector<sim::RobotVisual>& out) { for (std::size_t i = from; i < p.size(); ++i) out.push_back(ball(p[i], r * (from ? .35 + .65 * double(i - from) / double(p.size() - from) : 1), c)); };

  // 1. 끌기: 목표 (공) 는 정해 둔 곡선, 팔은 노드가 100 Hz 로 낸 명령 그대로
  const auto drag = [](double t) { const double a = 2 * M_PI * t / 6.4, e = smooth(0, 1.2, t); return P3{.185 + .025 * std::sin(2 * a) * e, .13 * std::sin(a) * e, .20 + .055 * std::sin(2 * a + .9) * e}; };
  constexpr double kPitch = .35; Joints now = reach(drag(0), kPitch, {0, -1, .3, .7});
  {
    manip::ArmServoNode servo(context, "arm_servo", {{"max_joint_speed", 1.6}, {"max_joint_accel", 6.0}, {"lower_limits", std::vector<double>(kLower.begin(), kLower.end())}, {"upper_limits", std::vector<double>(kUpper.begin(), kUpper.end())}});
    auto sub = io.subscribe<msgs::JointState>("arm_joint_command_servo", [&](const msgs::JointState& m) { for (std::size_t i = 0; i < m.name.size(); ++i) for (std::size_t k = 0; k < 4; ++k) if (m.name[i] == kNames[k]) now[k] = m.position[i]; });
    io.publish("robot_description", msgs::String{text(urdf)}, srf_engine::QOS_LATCHED);
    std::vector<P3> path; std::vector<double> gap;
    for (int k = 0; k < 680; ++k) {
      const double t = k * .01; clock->set(t + .01); const auto at = drag(t); const auto p = to_base.apply({at[0], at[1], at[2]});
      msgs::JointState state; state.header.stamp = t; state.name = kNames; state.position.assign(now.begin(), now.end()); io.publish("joint_states", state);
      if (k % 3 == 0) { char json[160]; std::snprintf(json, sizeof json, "{\"x\":%.5f,\"y\":%.5f,\"z\":%.5f,\"pitch\":%.3f}", p.x, p.y, p.z, kPitch); io.publish("arm_servo/target", msgs::String{json}); }
      path.push_back(world_tip(now)); gap.push_back(std::hypot(path.back()[0] - at[0], path.back()[1] - at[1], path.back()[2] - at[2]));
      if (k * 30 / 100 >= int(film.size())) { Shot s; s.q = now; trail(path, path.size() > 160 ? path.size() - 160 : 1, kMint, .0032, s.extra); s.extra.push_back(ball(at, .0135, kWhite)); for (int i = 0; i < 3; ++i) for (const double side : {-1., 1.}) { auto q = at; q[std::size_t(i)] += side * .034; s.extra.push_back(ball(q, .0055, i == 0 ? kCoral : i == 1 ? kMint : Color{1, .70, .30})); } film.push_back(s); }
    }
    std::sort(gap.begin() + 0, gap.end()); std::fprintf(stderr, "servo: 목표와 손끝 사이 중앙 %.1f mm · 최대 %.1f mm\n", gap[gap.size() / 2] * 1e3, gap.back() * 1e3);
  }

  // 2. 상자 사이로: 두 자세 사이에 상자
  const std::vector<Block> blocks{{{.235, .0, .0}, {.055, .055, .15}}, {{.13, -.30, .0}, {.06, .06, .13}}, {{.10, .30, .0}, {.06, .06, .10}}};
  const Joints a = reach({.20, .15, .11}, .25, now), b = reach({.20, -.15, .11}, .25, a);
  constexpr double kCell = .01; manip::PlanningScene::Map map; map.voxel_size = kCell; map.low = {-56, -48, -3}; map.size = {104, 96, 66};
  for (int z = 0; z < map.size[2]; ++z) for (int y = 0; y < map.size[1]; ++y) for (int x = 0; x < map.size[0]; ++x) { const P3 p{(map.low[0] + x + .5) * kCell, (map.low[1] + y + .5) * kCell, (map.low[2] + z + .5) * kCell}; bool full = p[2] < 0; for (const auto& k : blocks) full |= std::abs(p[0] - k.at[0]) < k.size[0] / 2 && std::abs(p[1] - k.at[1]) < k.size[1] / 2 && p[2] < k.size[2]; map.cells.push_back(full ? manip::PlanningScene::Cell::kOccupied : manip::PlanningScene::Cell::kFree); }
  const auto values = [&](const Joints& q) { auto v = body->values({{"gripper_left_joint", .01}, {"gripper_right_joint", .01}}); body->set_arm(v, q); return v; };
  const manip::SweptCells none(kCell); const manip::PlanningScene scene(body, map, none, {}, values(a), manip::PlanningScene::Unseen::kBlocked, .01);
  const auto hits = [&](const Joints& q) { return !body->each(body->place({}, values(q)), true, [&](const P3& p, std::size_t) { return std::none_of(blocks.begin(), blocks.end(), [&](const Block& k) { return std::abs(p[0] - k.at[0]) < k.size[0] / 2 && std::abs(p[1] - k.at[1]) < k.size[1] / 2 && p[2] < k.size[2]; }); }); };
  const auto plan = [&](const char* type, const Joints& from, const Joints& to, bool see) { auto planner = manip::builtin_planners().create(type); manip::PlanOptions opt; planner->initialize(io, "planner", chain, opt); manip::PlanningRequest r; r.start = from; r.goal = to; r.max_joint_speed = .9; r.max_joint_accel = 2; r.cartesian_speed = .12; if (see) r.why_invalid = [&](const Joints& q) { return scene.why_invalid(q); }, r.scene = &scene; auto out = planner->plan(r); std::fprintf(stderr, "%s: %s %.2f s, %zu 점 %s\n", type, out.success ? "됨" : "안 됨", out.trajectory.duration, out.trajectory.points.size(), out.error.c_str()); if (!out.success) std::exit(1); return out.trajectory; };
  const auto along = [](const manip::Trajectory& t, double s) { std::size_t i = 1; while (i + 1 < t.points.size() && t.points[i].time < s) ++i; const auto &p = t.points[i - 1], &q = t.points[i]; const double u = std::clamp((s - p.time) / std::max(1e-9, q.time - p.time), 0., 1.); Joints r{}; for (std::size_t k = 0; k < 4; ++k) r[k] = p.position[k] + u * (q.position[k] - p.position[k]); return r; };
  const auto straight = plan("srf_moveit/CartesianPlanner", a, b, false), round = plan("srf_moveit/TrajOptPlanner", a, b, true), back = plan("srf_moveit/TrajOptPlanner", b, a, true);
  double touch = -1; for (double s = 0; s <= straight.duration && touch < 0; s += .005) if (hits(along(straight, s))) touch = s;
  for (const auto* t : {&round, &back}) for (double s = 0; s <= t->duration; s += .005) if (hits(along(*t, s))) { std::fprintf(stderr, "돌아가는 길이 닿는다 %.2f\n", s); return 1; }
  if (touch < 0) { std::fprintf(stderr, "곧은 길이 안 닿는다\n"); return 1; } std::fprintf(stderr, "곧은 길은 %.2f / %.2f s 에 상자에 닿는다\n", touch, straight.duration);
  const auto line = [&](const manip::Trajectory& t, double until, const Color& c, std::vector<sim::RobotVisual>& out) { P3 last{9, 9, 9}; for (double s = 0; s <= until; s += .004) { const auto p = world_tip(along(t, s)); if (std::hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) > .0024) out.push_back(ball(p, .0028, c)), last = p; } };
  const Joints from = now; const auto hold = [&](double seconds, const std::function<Shot(double)>& f) { const int n = int(std::lround(seconds * 30)); for (int i = 0; i < n; ++i) film.push_back(f((i + 1.0) / n)); };
  const auto ends = [&](std::vector<sim::RobotVisual>& out) { out.push_back(ball(world_tip(a), .009, kWhite)); out.push_back(ball(world_tip(b), .009, kWhite)); };
  hold(1.0, [&](double u) { Shot s; const double w = smooth(0, 1, u); for (std::size_t k = 0; k < 4; ++k) s.q[k] = from[k] + w * (a[k] - from[k]); s.boxes = smooth(.35, 1, u); return s; });
  hold(.5, [&](double) { Shot s; s.q = a; s.boxes = 1; ends(s.extra); return s; });
  hold(touch, [&](double u) { Shot s; s.q = along(straight, u * touch); s.boxes = 1; line(straight, straight.duration, kCoral, s.extra); ends(s.extra); return s; });
  hold(.8, [&](double u) { Shot s; s.q = along(straight, touch); s.boxes = 1; s.flash = 1 - smooth(.5, 1, u); line(straight, straight.duration, kCoral, s.extra); ends(s.extra); return s; });
  hold(touch * .6, [&](double u) { Shot s; s.q = along(straight, touch * (1 - smooth(0, 1, u))); s.boxes = 1; ends(s.extra); return s; });
  hold(.3, [&](double) { Shot s; s.q = a; s.boxes = 1; line(round, round.duration, kMint, s.extra); ends(s.extra); return s; });
  hold(round.duration, [&](double u) { Shot s; s.q = along(round, u * round.duration); s.boxes = 1; line(round, round.duration, kMint, s.extra); ends(s.extra); return s; });
  hold(.3, [&](double) { Shot s; s.q = b; s.boxes = 1; line(back, back.duration, kMint, s.extra); ends(s.extra); return s; });
  hold(back.duration, [&](double u) { Shot s; s.q = along(back, u * back.duration); s.boxes = 1; line(back, back.duration, kMint, s.extra); ends(s.extra); return s; });
  hold(.6, [&](double) { Shot s; s.q = a; s.boxes = 1; ends(s.extra); return s; });
  std::fprintf(stderr, "영상 %.1f s\n", double(film.size()) / 30);

  std::vector<int> wanted; if (mode == "video") for (std::size_t i = 0; i < film.size(); ++i) wanted.push_back(int(i)); else { std::istringstream s(mode); for (std::string v; std::getline(s, v, ',');) wanted.push_back(int(std::stod(v) * 30)); }
  rd::Lighting light; light.key = 2.1F, light.fill = 1.9F, light.sky = {.92F, .94F, 1.0F}, light.ground = {.55F, .55F, .55F}, light.background = {0, 0, 0};
  rd::RenderOptions options; options.threads = 6, options.vignette = 0; rd::Frame frame; rd::Camera cam; cam.width = std::stoi(argv[4]), cam.height = std::stoi(argv[5]), cam.far = 20; const bool tall = cam.height > cam.width; cam.set_fov(tall ? .56 : .80);
  for (const int f : wanted) {
    const auto& s = film.at(std::size_t(f)); std::vector<sim::RobotVisual> v;
    if (s.boxes > 0) for (std::size_t i = 0; i < blocks.size(); ++i) { const auto& k = blocks[i]; sim::RobotVisual x; x.size = k.size; x.size[2] *= s.boxes; x.transform.translation = {k.at[0], k.at[1], x.size[2] / 2}; const double r = i == 0 ? s.flash : 0; x.color = {.20 + .60 * r, .21 - .06 * r, .24 - .16 * r}; x.emission = .55 * r; x.roughness = .6; v.push_back(x); }
    v.insert(v.end(), s.extra.begin(), s.extra.end());
    std::vector<rd::Instance> all; rd::add_visual_instances(v, -1, all); mesh.add_instances({0, 0, 0}, named(s.q), all);
    const double t = f / 30.0, u = t / (double(film.size()) / 30), az = .55 - 1.25 * smooth(6, 19, t), el = .42 + .22 * smooth(6, 8.5, t), d = tall ? 1.24 : 1.14; const double w = smooth(6, 8.5, t); const msgs::Vector3 look{.09 + .07 * w, 0, (tall ? .16 : .185) - (tall ? .06 : .055) * w};
    cam.world_from_optical = rd::Pose::scale_free_look({look.x + std::cos(az) * std::cos(el) * d, look.y + std::sin(az) * std::cos(el) * d, look.z + std::sin(el) * d}, {look.x, look.y, look.z});
    rd::render_camera(cam, all, light, frame, options); std::fwrite(frame.rgb.data(), 1, frame.rgb.size(), stdout);
  }
}
