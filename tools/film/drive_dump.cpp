// 주행 영상에 쓸 것을 적는다: examples/twin 의 시뮬레이터 (./simulator --headless) 에 네트워크로 붙어 갈 곳을 차례로 보내고, 로봇이 아는 것을 받아 적는다
//   drive_dump <host:port> <DIR>
// DIR/log.txt 의 줄: J 시각 x y yaw · S 시각 3D 지도 파일 · C 시각 비용 지도 파일 · P 시각 길의 x y … · G 시각 목표 x y · E 시각 일 · N 계획기 x y … (같은 두 자리를 계획기 넷이)
#include <chrono>
#include <cmath>
#include <cstdio>
#include <filesystem>
#include <mutex>
#include <thread>

#include "srf_engine/action.hpp"
#include "srf_engine/app.hpp"
#include "srf_engine/cloud_io.hpp"
#include "srf_engine/math.hpp"
#include "srf_engine/msgs.hpp"
#include "srf_engine/qos.hpp"
#include "srf_nav/codecs.hpp"
#include "srf_nav/msgs.hpp"
#include "srf_tf/buffer.hpp"
#include "srf_tf/tf_topics.hpp"
namespace msgs = srf_engine::msgs;

int main(int, char** argv) {
  const std::string out = argv[2];
  std::filesystem::create_directories(out);
  srf_nav::register_codecs();
  srf_engine::net::PeerNetworkOptions network;
  network.name = "film", network.servers = {srf_engine::net::PeerServer{argv[1]}}, network.security = false;
  srf_engine::App app(nullptr, network);
  srf_engine::Node io(app.context(), "film");
  FILE* log = std::fopen((out + "/log.txt").c_str(), "w");
  std::mutex lock;
  const auto began = std::chrono::steady_clock::now();
  const auto now = [&] { return std::chrono::duration<double>(std::chrono::steady_clock::now() - began).count(); };
  const auto say = [&](const std::string& s) { std::lock_guard l(lock); std::fprintf(log, "E %.3f %s\n", now(), s.c_str()), std::fflush(log), std::fprintf(stderr, "%.1f %s\n", now(), s.c_str()); };
  const auto file = [&](char kind, int number) {  // lock 을 쥐고
    char name[32];
    std::snprintf(name, sizeof name, "%c_%04d.bin", kind, number);
    std::fprintf(log, "%c %.3f %s\n", kind == 's' ? 'S' : 'C', now(), name);
    return std::fopen((out + "/" + name).c_str(), "wb");
  };
  srf_tf::Buffer tf;
  srf_tf::TransformListener listener(tf, io);
  int clouds = 0, costs = 0;
  io.subscribe<msgs::PointCloud2>(srf_engine::MAP_SURFACE_TOPIC_NAME, [&](const msgs::PointCloud2& m) {
    std::vector<std::array<float, 3>> p;
    std::vector<std::array<std::uint8_t, 3>> c;
    if (!srf_engine::read_cloud(m, p, c)) return;
    c.resize(p.size(), {200, 200, 200});
    std::lock_guard l(lock);
    FILE* f = file('s', clouds++);
    const std::uint32_t n = static_cast<std::uint32_t>(p.size());
    std::fwrite(&n, 4, 1, f), std::fwrite(p.data(), 12, n, f), std::fwrite(c.data(), 3, n, f), std::fclose(f);
  }, srf_engine::QOS_LATCHED);
  io.subscribe<msgs::OccupancyGrid>("global_costmap/costmap", [&](const msgs::OccupancyGrid& m) {
    std::lock_guard l(lock);
    FILE* f = file('c', costs++);
    const double head[5]{double(m.info.width), double(m.info.height), m.info.resolution, m.info.origin.position.x, m.info.origin.position.y};
    std::fwrite(head, 8, 5, f), std::fwrite(m.data.data(), 1, m.data.size(), f), std::fclose(f);
  }, srf_engine::QOS_LATCHED);
  const auto points = [&](const msgs::Path& p) { for (const auto& q : p.poses) std::fprintf(log, " %.3f %.3f", q.pose.position.x, q.pose.position.y); std::fprintf(log, "\n"); };
  io.subscribe<msgs::Path>("plan", [&](const msgs::Path& p) { std::lock_guard l(lock); std::fprintf(log, "P %.3f", now()), points(p); }, srf_engine::QOS_LATCHED);
  io.create_timer(.05, [&] {
    try {
      const auto t = tf.lookup_transform("map", "base_footprint");
      std::lock_guard l(lock);
      std::fprintf(log, "J %.3f %.4f %.4f %.4f\n", now(), t.transform.translation.x, t.transform.translation.y, srf_engine::math::yaw_of(t.transform.rotation));
    } catch (const std::exception&) {}  // 아직 안 왔다
  });
  std::this_thread::sleep_for(std::chrono::seconds(6));
  srf_engine::ActionClient<srf_nav::NavigateToPoseGoal, srf_nav::NavigateToPoseFeedback, srf_nav::NavigateToPoseResult> go(io, srf_nav::NAVIGATE_TO_POSE_ACTION);
  srf_engine::ActionClient<srf_nav::ComputePathToPoseGoal, srf_nav::ComputePathToPoseFeedback, srf_nav::ComputePathToPoseResult> plan(io, srf_nav::COMPUTE_PATH_TO_POSE_ACTION);
  say("start");
  for (const auto& [x, y] : std::vector<std::pair<double, double>>{{3.4, .1}, {2.9, 1.9}, {2.0, 1.9}, {3.3, .4}, {.4, -.3}, {-.5, 1.6}, {3.0, 1.9}, {0, 0}}) {
    { std::lock_guard l(lock); std::fprintf(log, "G %.3f %.3f %.3f\n", now(), x, y); }
    srf_nav::NavigateToPoseGoal g;
    g.pose.header.frame_id = "map", g.pose.header.stamp = io.now(), g.pose.pose.position = {x, y, 0}, g.pose.pose.orientation = srf_engine::math::from_yaw(0);
    say("end " + std::to_string(static_cast<int>(go.send_goal(g)->result(120.0).status)));
  }
  for (const char* id : {"GridBased", "Theta", "Smac2D", "SmacHybrid"}) {
    srf_nav::ComputePathToPoseGoal g;
    g.use_start = true, g.planner_id = id, g.start.header.frame_id = g.goal.header.frame_id = "map";
    g.start.pose.position = {-.4, -.6, 0}, g.goal.pose.position = {3.2, 1.7, 0}, g.start.pose.orientation = g.goal.pose.orientation = srf_engine::math::from_yaw(0);
    const auto r = plan.send_goal(g)->result(20.0);
    const auto* found = std::any_cast<srf_nav::ComputePathToPoseResult>(&r.result);
    if (found) { std::lock_guard l(lock); std::fprintf(log, "N %s", id), points(found->path); }
    say(std::string("planned ") + id + (found ? " " + std::to_string(found->path.poses.size()) : " 답이 없다"));
  }
  say("over"), std::fclose(log);
  std::_Exit(0);
}
