// 팔 시험대 (srf-examples/examples/manipulator) 를 제 속도로 돌리며 영상에 쓸 것을 적는다: 관절 · 카메라로 쌓은 3D 지도 · 계획한 길 · 닿음
//   bench_dump --config configs/app.yaml --world configs/worlds/random.yaml --seed 2 --out DIR             둘러보기 → 같은 길을 계획기마다
//   bench_dump --config configs/app.yaml --policies fast폴더,gentle폴더 --out DIR                          빈 작업대에서 같은 목표를 MoveIt → 정책 → 정책
// DIR/log.txt 의 줄: J 시각 관절 다섯 (joint1-4 · gripper_left) · S 시각 surface 파일 · E 시각 일 (말로) · P 시각 길의 손끝 x y z … · G 시각 목표 x y z
// 빨리 감지 않는다: 4 배속이면 사진과 팔 자세의 때가 어긋나 지도에 없는 물건이 생긴다
#include <chrono>
#include <cstdio>
#include <filesystem>
#include <mutex>
#include <random>
#include <sstream>

#include "srf_engine/cloud_io.hpp"
#include "srf_engine/util/args.hpp"
#include "tools/bench.hpp"

using manipulator::Joints;
using manipulator::tools::Bench;

int main(int argc, char** argv) try {
  const srf_engine::Args args(argc, argv);
  const std::string out = args.get("--out", "film"), policies = args.get("--policies", "");
  std::filesystem::create_directories(out);
  FILE* log = std::fopen((out + "/log.txt").c_str(), "w");
  std::mutex lock;
  const auto began = Bench::Clock::now();
  const auto now = [&] { return Bench::since(began); };

  manipulator::sim::SimulationOptions options;
  options.config = args.get("--config", ""), options.world = args.get("--world", ""), options.camera = policies.empty();
  if (policies.empty()) options.world_seed = static_cast<unsigned>(args.get("--seed", 2));
  Bench bench(options, 1.0);
  const auto say = [&](const std::string& what) { std::lock_guard l(lock); std::fprintf(log, "E %.3f %s\n", now(), what.c_str()), std::fflush(log), std::fprintf(stderr, "%.1f %s\n", now(), what.c_str()); };
  const auto tip = [&](const Joints& q) { const auto p = bench.chain().tcp(q); return std::array<double, 3>{p.x, p.y, p.z}; };
  const auto goal = [&](const Joints& q) { const auto p = tip(q); std::lock_guard l(lock); std::fprintf(log, "G %.3f %.4f %.4f %.4f\n", now(), p[0], p[1], p[2]); };

  bench.node().subscribe<srf_engine::msgs::JointState>("joint_states", [&](const srf_engine::msgs::JointState& m) {
    std::map<std::string, double> q;
    for (std::size_t i = 0; i < m.name.size(); ++i) q[m.name[i]] = m.position[i];
    std::lock_guard l(lock);
    std::fprintf(log, "J %.3f %.4f %.4f %.4f %.4f %.4f\n", now(), q["joint1"], q["joint2"], q["joint3"], q["joint4"], q["gripper_left_joint"]);
  }, srf_engine::QOS_DEFAULT);
  int surfaces = 0;
  bench.node().subscribe<srf_engine::msgs::PointCloud2>(srf_engine::MAP_SURFACE_TOPIC_NAME, [&](const srf_engine::msgs::PointCloud2& m) {
    std::vector<std::array<float, 3>> points;
    std::vector<std::array<std::uint8_t, 3>> colors;
    if (!srf_engine::read_cloud(m, points, colors)) return;
    colors.resize(points.size(), {200, 200, 200});
    char name[32];
    std::snprintf(name, sizeof name, "s_%04d.bin", surfaces++);
    FILE* f = std::fopen((out + "/" + name).c_str(), "wb");
    const std::uint32_t n = static_cast<std::uint32_t>(points.size());
    std::fwrite(&n, 4, 1, f), std::fwrite(points.data(), 12, n, f), std::fwrite(colors.data(), 3, n, f), std::fclose(f);
    std::lock_guard l(lock);
    std::fprintf(log, "S %.3f %s\n", now(), name);
  }, srf_engine::QOS_LATCHED);

  if (policies.empty()) {
    say("look");
    say("looked " + bench.look_around());
    std::this_thread::sleep_for(std::chrono::seconds(2));
    constexpr Joints kLeft{0.55, -0.4, 0.8, 0.5}, kRight{-0.60, -0.4, 0.8, 0.5}, kHigh{0.05, 0.2, -0.6, 0.6};  // tools/compare.cpp 와 같은 자세
    const auto path = [&](const Bench::Result& r) {
      std::lock_guard l(lock);
      std::fprintf(log, "P %.3f", now());
      for (const auto& point : r.trajectory.points) {
        const auto& names = r.trajectory.joint_names;
        Joints q{};
        for (std::size_t i = 0; i < names.size() && i < point.positions.size(); ++i) for (std::size_t k = 0; k < 4; ++k) if (names[i] == "joint" + std::to_string(k + 1)) q[k] = point.positions[i];
        const auto p = tip(q);
        std::fprintf(log, " %.4f %.4f %.4f", p[0], p[1], p[2]);
      }
      std::fprintf(log, "\n");
    };
    const auto send = [&](const char* label, const Joints& to, const char* planner, bool sees) {
      bench.see(sees), goal(to), (void)bench.touched();
      say(std::string("ask ") + label);
      const auto planned = bench.go(to, planner, true);
      if (planned.error_code != 0) return say(std::string("refused ") + label + " " + planned.error_msg);
      path(planned);
      say(std::string("go ") + label);
      const auto result = bench.go(to, planner);
      const auto touched = bench.touched();
      say(std::string("done ") + label + (bench.off(to) < 0.05 ? " arrived" : " missed") + (touched.empty() ? "" : " touched " + touched));
    };
    const auto back = [&](const Joints& to) { bench.see(true); say("back"); (void)bench.go(to, "srf_moveit/RRTConnectPlanner"); std::this_thread::sleep_for(std::chrono::milliseconds(800)); };
    for (const auto& [label, planner, sees] : std::vector<std::tuple<const char*, const char*, bool>>{{"traj_opt", "srf_moveit/TrajOptPlanner", true}, {"cartesian", "srf_moveit/CartesianPlanner", true}, {"joint_space", "srf_moveit/JointSpacePlanner", true}, {"rrt_connect", "srf_moveit/RRTConnectPlanner", true}, {"straight_blind", "srf_moveit/JointSpacePlanner", false}}) {
      back(kLeft);
      send(label, kHigh, planner, sees);
      std::this_thread::sleep_for(std::chrono::seconds(1));
    }
    back(kLeft);
    send("traj_opt_right", kRight, "srf_moveit/TrajOptPlanner", true);
    send("traj_opt_high", kHigh, "srf_moveit/TrajOptPlanner", true);
    send("traj_opt_left", kLeft, "srf_moveit/TrajOptPlanner", true);
  } else {
    std::mt19937 random(static_cast<unsigned>(args.get("--seed", 2)));
    std::vector<Joints> targets;
    for (int i = args.get("--targets", 6); i > 0; --i) targets.push_back(bench.sample(random));
    std::vector<std::string> names{"moveit"};
    std::stringstream list(policies);
    for (std::string folder; std::getline(list, folder, ',');) names.push_back(folder);
    std::string on = manipulator::tools::kTrajectory;
    for (const auto& name : names) {
      const std::string wanted = name == "moveit" ? manipulator::tools::kTrajectory : manipulator::tools::kPolicy;
      if (name != "moveit") bench.use_policy(std::filesystem::absolute(name));
      if (wanted != on && !bench.switch_to(wanted, on)) throw std::runtime_error("제어기를 못 바꿨다");
      on = wanted;
      say("policy " + std::filesystem::path(name).filename().string());
      for (const auto& target : targets) {
        goal(target);
        const auto r = name == "moveit" ? bench.go_measured(target, "srf_moveit/JointSpacePlanner", 5.0) : bench.reach(target, 5.0);
        char line[96];
        std::snprintf(line, sizeof line, "end %s %.2f s %.1f mm %.1f deg", r.arrived ? "arrived" : "missed", r.seconds, r.off_mm, r.off_deg), say(line);
      }
    }
  }
  std::fclose(log);
  std::_Exit(0);
} catch (const std::exception& e) {
  std::fprintf(stderr, "%s\n", e.what());
  return 1;
}
