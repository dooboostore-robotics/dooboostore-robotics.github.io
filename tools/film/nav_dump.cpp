// 문 두 개짜리 벽 둘. 로봇이 고른 문으로 다가가면 상자가 그 문을 막는다 → srf-nav 가 라이다로 보고 길을 다시 짠다 → nav.json · nav.costs
// 상자가 막는 때와 자리만 정해 둔 것. 길 · 비용 지도 · 속도 명령은 모두 노드가 낸다. 실시간으로 돈다 (./nav_dump <폴더>)
#include <chrono>
#include <cmath>
#include <cstdio>
#include <memory>
#include <mutex>
#include <string>
#include <thread>
#include <vector>
#include "srf_engine/action.hpp"
#include "srf_engine/context.hpp"
#include "srf_engine/math.hpp"
#include "srf_engine/qos.hpp"
#include "srf_nav/msgs.hpp"
#include "srf_nav/nodes/behavior_server_node.hpp"
#include "srf_nav/nodes/bt_navigator_node.hpp"
#include "srf_nav/nodes/controller_server_node.hpp"
#include "srf_nav/nodes/costmap_node.hpp"
#include "srf_nav/nodes/planner_server_node.hpp"
#include "srf_simulator/robots/robotis/turtlebot3_manipulation/turtlebot3_manipulation.hpp"
#include "srf_simulator/world.hpp"
#include "srf_tf/tf_topics.hpp"
using namespace srf_engine; namespace sim = srf_simulator; using Strings = std::vector<std::string>;
constexpr double W = 7.0, H = 4.4, R = .05, T = .05;
struct Box { double x, y, from_y, trigger_x; double t0 = -1; double at(double t) const { if (t0 < 0) return from_y; double u = std::min(1.0, (t - t0) / 1.2); u = u * u * (3 - 2 * u); return from_y + (y - from_y) * u; } };
int main(int, char** argv) {
  const std::string out = argv[1]; Context context; Node io(context, "sim"); sim::World world;
  std::vector<sim::Wall> walls{{W / 2, 0, W / 2 + T, T, .5}, {W / 2, H, W / 2 + T, T, .5}, {0, H / 2, T, H / 2, .5}, {W, H / 2, T, H / 2, .5}};
  auto partition = [&](double x, std::vector<std::pair<double, double>> solid) { for (auto [a, b] : solid) walls.push_back({x, (a + b) / 2, T, (b - a) / 2, .5}); };
  partition(2.4, {{0, 1.55}, {2.45, 3.2}, {4.1, H}}); partition(4.7, {{0, .4}, {1.3, 2.9}, {3.8, H}});
  for (const auto& w : walls) world.add_wall(w);
  // 상자 둘: 문 옆 (벽 뒤) 에 있다가 미끄러져 문을 막는다
  std::vector<Box> boxes{{2.72, 2.0, .95, 1.35}, {5.02, 3.35, 2.35, 3.35}}; const double half = .42, depth = .2;
  auto* bot = static_cast<sim::robots::robotis::TurtleBot3Manipulation*>(world.add(std::make_unique<sim::robots::robotis::TurtleBot3Manipulation>(), msgs::Pose2D{.6, 2.0, 0}));

  msgs::OccupancyGrid map; map.header = {io.now(), "map"}; map.info.resolution = R; map.info.width = int(W / R + .5); map.info.height = int(H / R + .5); map.data.assign(map.info.width * map.info.height, 0);
  for (unsigned y = 0; y < map.info.height; ++y) for (unsigned x = 0; x < map.info.width; ++x) for (const auto& w : walls) if (std::abs((x + .5) * R - w.center_x) <= w.half_x + .01 && std::abs((y + .5) * R - w.center_y) <= w.half_y + .01) map.data[y * map.info.width + x] = 100;
  io.publish("map", map, QOS_LATCHED);
  srf_tf::StaticTransformBroadcaster fixed(io); srf_tf::TransformBroadcaster moving(io);
  auto tf = [&](const char* a, const char* b, double x, double y, double yaw) { msgs::TransformStamped m; m.header = {io.now(), a}; m.child_frame_id = b; m.transform.translation = {x, y, 0}; m.transform.rotation = math::from_yaw(yaw); return m; };
  fixed.send_transform(tf("map", "odom", 0, 0, 0));
  auto send_pose = [&] { moving.send_transform(tf("odom", "base_footprint", bot->pose.x, bot->pose.y, bot->pose.theta)); }; send_pose();

  srf_nav::CostmapNode global(context, "global_costmap", {{"plugins", Strings{"static_layer", "obstacle_layer", "inflation_layer"}}, {"robot_radius", .17}, {"inflation_radius", .45}, {"obstacle_max_range", 3.0}, {"raytrace_max_range", 3.5}});
  srf_nav::CostmapNode local(context, "local_costmap", {{"global_frame", "odom"}, {"plugins", Strings{"obstacle_layer", "inflation_layer"}}, {"rolling_window", true}, {"width", 2.0}, {"height", 2.0}, {"robot_radius", .17}, {"inflation_radius", .4}});
  srf_nav::PlannerServerNode planner(context, global, "planner_server"); srf_nav::ControllerServerNode controller(context, local, "controller_server", {{"cmd_vel_topic", "cmd_vel"}});
  srf_nav::BehaviorServerNode behavior(context); srf_nav::BtNavigatorNode navigator(context, "bt_navigator", {{"replanning_period", .5}});

  std::mutex m; msgs::Twist cmd; std::vector<std::pair<double, double>> plan; std::vector<std::int8_t> cost; std::string status = "-"; double scan_x = 0; std::vector<std::pair<double, double>> hits;
  auto s1 = io.subscribe<msgs::Twist>("cmd_vel", [&](const msgs::Twist& t) { std::lock_guard l(m); cmd = t; }, QOS_COMMAND);
  auto s2 = io.subscribe<msgs::Path>("plan", [&](const msgs::Path& p) { std::lock_guard l(m); plan.clear(); for (const auto& q : p.poses) plan.emplace_back(q.pose.position.x, q.pose.position.y); });
  auto s3 = io.subscribe<msgs::OccupancyGrid>("global_costmap/costmap", [&](const msgs::OccupancyGrid& g) { std::lock_guard l(m); cost = g.data; }, QOS_LATCHED);
  auto s4 = io.subscribe<msgs::String>("goal_status", [&](const msgs::String& s) { std::lock_guard l(m); status = s.data; });
  bot->set_scan_callback([&](const msgs::LaserScan& s) {
    { std::lock_guard l(m); hits.clear(); const auto p = bot->scan_pose(); for (std::size_t i = 0; i < s.ranges.size(); i += 2) if (std::isfinite(s.ranges[i]) && s.ranges[i] > .1) { const double a = p.theta + s.angle_min + i * s.angle_increment; hits.emplace_back(p.x + s.ranges[i] * std::cos(a), p.y + s.ranges[i] * std::sin(a)); } }
    io.publish("scan", s); });
  const auto lp = bot->scan_pose(); scan_x = lp.x - bot->pose.x; for (const char* f : {"base_scan", "laser", "lidar"}) fixed.send_transform(tf("base_footprint", f, scan_x, 0, 0));

  ActionClient<srf_nav::NavigateToPoseGoal, srf_nav::NavigateToPoseFeedback, srf_nav::NavigateToPoseResult> client(context, srf_nav::NAVIGATE_TO_POSE_ACTION);
  std::shared_ptr<void> keep; FILE* js = std::fopen((out + "/nav.json").c_str(), "w"); FILE* cs = std::fopen((out + "/nav.costs").c_str(), "wb");
  std::fprintf(js, "{\"w\":%u,\"h\":%u,\"res\":%g,\"walls\":[", map.info.width, map.info.height, R); for (std::size_t i = 0; i < walls.size(); ++i) std::fprintf(js, "%s[%g,%g,%g,%g]", i ? "," : "", walls[i].center_x, walls[i].center_y, walls[i].half_x, walls[i].half_y);
  std::fprintf(js, "],\"box\":[%g,%g],\"goal\":[6.4,2.2],\"f\":[", depth, half);
  const auto start = std::chrono::steady_clock::now(); double done = 1e9; bool first = true;
  for (int i = 0; i < 12000; ++i) {
    std::this_thread::sleep_until(start + std::chrono::milliseconds(10) * i); const double t = i * .01; if (t > done + 1.5) break;
    { std::lock_guard l(m); bot->set_command(cmd); }
    world.truncate_walls(walls.size()); for (auto& b : boxes) { if (b.t0 < 0 && bot->pose.x > b.trigger_x) b.t0 = t; world.add_wall({b.x, b.at(t), depth, half, .4}); }
    world.step(.01); if (i % 2 == 0) { send_pose(); msgs::Odometry o; o.header = {io.now(), "odom"}; o.child_frame_id = "base_footprint"; o.pose.pose.position = {bot->pose.x, bot->pose.y, 0}; o.pose.pose.orientation = math::from_yaw(bot->pose.theta); { std::lock_guard l(m); o.twist.twist = cmd; } io.publish("odom", o); }
    if (i == 150) { srf_nav::NavigateToPoseGoal g; g.pose.header = {io.now(), "map"}; g.pose.pose.position = {6.4, 2.2, 0}; keep = client.send_goal(g); }
    if (i % 10 == 0) { std::lock_guard l(m); if (cost.size() != map.data.size()) continue; if (done > 1e8 && std::hypot(bot->pose.x - 6.4, bot->pose.y - 2.2) < .3 && status == "reached") done = t;
      std::fprintf(js, "%s{\"t\":%.2f,\"p\":[%.4f,%.4f,%.4f],\"v\":[%.3f,%.3f],\"b\":[%.3f,%.3f],\"s\":\"%s\",\"plan\":[", first ? "" : ",", t, bot->pose.x, bot->pose.y, bot->pose.theta, cmd.linear.x, cmd.angular.z, boxes[0].at(t), boxes[1].at(t), status.c_str());
      for (std::size_t k = 0; k < plan.size(); ++k) std::fprintf(js, "%s%.3f,%.3f", k ? "," : "", plan[k].first, plan[k].second); std::fprintf(js, "],\"hits\":["); for (std::size_t k = 0; k < hits.size(); ++k) std::fprintf(js, "%s%.2f,%.2f", k ? "," : "", hits[k].first, hits[k].second); std::fprintf(js, "]}"); std::fwrite(cost.data(), 1, cost.size(), cs); first = false; } }
  std::fprintf(js, "]}\n"); std::fclose(js); std::fclose(cs); std::printf("done %.1f s, status %s, pose %.2f %.2f\n", done, status.c_str(), bot->pose.x, bot->pose.y);
  std::_Exit(0);  // 노드 스레드를 기다리지 않는다
}
