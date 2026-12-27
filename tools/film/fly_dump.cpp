// 3D 주행 영상에 쓸 것을 적는다: 낮은 벽 · 창문 · 들린 벽이 차례로 선 방을 드론이 srf-nav 로 간다 (노드와 값은 examples/multi-control-ws 의 드론과 같고, 계획기는 Theta*)
//   fly_dump <fly_world.yaml> <multi_control_description 폴더> <DIR>        실시간으로 돈다. DIR/log.txt 는 drive_dump 와 같고 P 와 J 에 높이가 붙는다
// 다른 것 하나: use_collision_detection 을 껐다. 켜면 제어기가 앞을 지금 높이로만 봐서, 오르는 중에 벽 앞에서 멈췄다 섰다 한다 (넘기는 한다, 43 초)
// 벽은 3D 지도의 점으로 미리 준다 (카메라로 본 것이 아니다). 몸이 벽에 닿으면 실패로 끝난다
#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <filesystem>
#include <mutex>
#include <thread>

#include "srf_engine/action.hpp"
#include "srf_engine/cloud_io.hpp"
#include "srf_engine/math.hpp"
#include "srf_engine/qos.hpp"
#include "srf_nav/controllers/controller_plugins.hpp"
#include "srf_nav/msgs.hpp"
#include "srf_nav/nodes/behavior_server_node.hpp"
#include "srf_nav/nodes/bt_navigator_node.hpp"
#include "srf_nav/nodes/controller_server_node.hpp"
#include "srf_nav/nodes/costmap_node.hpp"
#include "srf_nav/nodes/planner_server_node.hpp"
#include "srf_simulator/config/world_config.hpp"
#include "srf_simulator/robots/flying_robot.hpp"
#include "srf_simulator/world.hpp"
#include "srf_tf/tf_topics.hpp"
using namespace srf_engine;
namespace sim = srf_simulator;
using Params = std::map<std::string, ParamValue>;
using Strings = std::vector<std::string>;
struct Box { double x0, x1, y0, y1, z0, z1; };
constexpr double kLong = 11.4, kWide = 3.0, kTall = 3.0;
const std::vector<Box> kWalls{{3.2, 3.3, 0, kWide, 0, .9},                                                                                                        // 넘는다
                              {6.0, 6.1, 0, 1.2, 0, kTall}, {6.0, 6.1, 2.4, kWide, 0, kTall}, {6.0, 6.1, 1.2, 2.4, 0, 1.0}, {6.0, 6.1, 1.2, 2.4, 2.2, kTall},  // 창문으로
                              {8.9, 9.0, 0, kWide, 1.2, kTall}};                                                                                                  // 밑으로

int main(int, char** argv) {
  const std::string out = argv[3];
  std::filesystem::create_directories(out);
  Context context;
  Node io(context, "sim");
  sim::World world(sim::WorldConfig::load(argv[1], sim::with_simulator_package({{"multi_control_description", argv[2]}})), [](const sim::ObjectConfig& body, const sim::RobotConfig& robot) { return std::make_unique<sim::robots::FlyingRobot>(body, robot); });
  auto& drone = dynamic_cast<sim::robots::FlyingRobot&>(*world.find("drone"));

  std::vector<std::array<float, 3>> points;
  std::vector<std::array<std::uint8_t, 3>> colors;
  for (const auto& b : kWalls)
    for (double x = b.x0; x <= b.x1 + 1e-6; x += .05) for (double y = b.y0 + .025; y < b.y1; y += .05) for (double z = b.z0 + .025; z < b.z1; z += .05) {
      const bool skin = x < b.x0 + .01 || x > b.x1 - .01;
      if (!skin) continue;
      points.push_back({float(x), float(y), float(z)});
      const double u = z / kTall;  // 높이마다 다른 색
      colors.push_back({std::uint8_t(60 + 195 * u), std::uint8_t(130 + 40 * u), std::uint8_t(255 - 180 * u)});
    }
  const auto cloud = make_cloud(points, colors, "map", 0.0);
  { FILE* f = std::fopen((out + "/s_0000.bin").c_str(), "wb"); std::vector<std::array<float, 3>> p; std::vector<std::array<std::uint8_t, 3>> c; for (std::size_t i = 0; i < points.size(); ++i) if (std::any_of(kWalls.begin(), kWalls.end(), [&](const Box& b) { return std::abs(points[i][0] - b.x0) < .01; })) p.push_back(points[i]), c.push_back(colors[i]);  // 영상에는 앞면만
    const std::uint32_t n = std::uint32_t(p.size()); std::fwrite(&n, 4, 1, f), std::fwrite(p.data(), 12, n, f), std::fwrite(c.data(), 3, n, f), std::fclose(f); }

  msgs::OccupancyGrid map;
  map.header = {io.now(), "map"}, map.info.resolution = .05, map.info.width = unsigned(kLong / .05 + .5), map.info.height = unsigned(kWide / .05 + .5), map.data.assign(map.info.width * map.info.height, 0);
  io.publish("map", map, QOS_LATCHED);
  srf_tf::StaticTransformBroadcaster fixed(io);
  srf_tf::TransformBroadcaster moving(io);
  const auto tf = [&](const char* a, const char* b, double x, double y, double z, double yaw) { msgs::TransformStamped m; m.header = {io.now(), a}, m.child_frame_id = b, m.transform.translation = {x, y, z}, m.transform.rotation = math::from_yaw(yaw); return m; };
  fixed.send_transform(tf("map", "odom", 0, 0, 0, 0));
  const auto here = [&] { moving.send_transform(tf("odom", "base_link", drone.pose.x, drone.pose.y, drone.z, drone.pose.theta)); };
  here();

  Params costmap{{"robot_base_frame", std::string("base_link")}, {"resolution", .05}, {"robot_radius", .2}, {"plugins", Strings{"static_layer", "voxel_layer", "inflation_layer"}}, {"min_obstacle_height", .05}, {"max_obstacle_height", 3.0}, {"z_voxels", std::int64_t{15}}, {"z_resolution", .2}};
  Params global = costmap, local = costmap;
  global.insert({{"global_frame", std::string("map")}, {"inflation_radius", .5}, {"cost_scaling_factor", 3.0}, {"track_unknown_space", false}});
  local["plugins"] = Strings{"voxel_layer", "inflation_layer"};
  local.insert({{"global_frame", std::string("odom")}, {"rolling_window", true}, {"width", 3.0}, {"height", 3.0}, {"update_frequency", 10.0}, {"inflation_radius", .3}, {"cost_scaling_factor", 1.0}});
  srf_nav::CostmapNode global_costmap(context, "global_costmap", global), local_costmap(context, "local_costmap", local);
  srf_nav::PlannerServerNode planner(context, global_costmap, "planner_server", {{"planner_plugins", Strings{"Theta"}}, {"Theta.plugin", std::string("nav2_theta_star_planner::ThetaStarPlanner")}, {"keep_altitude", true}, {"plan_3d", true}});
  srf_nav::ControllerServerNode controller(context, local_costmap, "controller_server",
      Params{{"controller_plugins", Strings{"FollowPath"}}, {"cmd_vel_topic", std::string("cmd_vel_nav")}, {"controller_frequency", 50.0}, {"progress_checker.movement_time_allowance", 60.0}, {"general_goal_checker.xy_goal_tolerance", .2}, {"general_goal_checker.yaw_goal_tolerance", .35}, {"max_linear_accel", 0.0}, {"max_angular_accel", 0.0},
             {"FollowPath.plugin", std::string("nav2_regulated_pure_pursuit_controller::RegulatedPurePursuitController")}, {"FollowPath.desired_linear_vel", .8}, {"FollowPath.lookahead_dist", .5}, {"FollowPath.use_collision_detection", false}, {"FollowPath.allow_reversing", false}, {"FollowPath.use_rotate_to_heading", true}, {"FollowPath.rotate_to_heading_min_angle", .35}, {"FollowPath.rotate_to_heading_angular_vel", 1.0}, {"FollowPath.max_angular_accel", 2.0}, {"FollowPath.regulated_linear_scaling_min_radius", .3}, {"FollowPath.regulated_linear_scaling_min_speed", .1}, {"FollowPath.approach_velocity_scaling_dist", .8}, {"FollowPath.min_approach_linear_velocity", .08},
             {"max_vel_z", .5}, {"general_goal_checker.z_goal_tolerance", .15}},
      srf_nav::builtin_controllers());
  srf_nav::BehaviorServerNode behavior(context, local_costmap, "behavior_server", {{"cmd_vel_topic", std::string("cmd_vel_nav")}});
  srf_nav::BtNavigatorNode navigator(context, "bt_navigator", {{"robot_base_frame", std::string("base_link")}, {"replanning_period", 1.0}});

  std::mutex lock;
  FILE* log = std::fopen((out + "/log.txt").c_str(), "w");
  std::fprintf(log, "S 0 s_0000.bin\n");
  double t = 0;
  auto s1 = io.subscribe<msgs::Twist>("cmd_vel_nav", [&](const msgs::Twist& m) { drone.set_command(m); }, QOS_COMMAND);
  auto s2 = io.subscribe<msgs::Path>("plan", [&](const msgs::Path& p) { std::lock_guard l(lock); std::fprintf(log, "P %.3f", t); for (const auto& q : p.poses) std::fprintf(log, " %.3f %.3f %.3f", q.pose.position.x, q.pose.position.y, q.pose.position.z); std::fprintf(log, "\n"); });
  ActionClient<srf_nav::NavigateToPoseGoal, srf_nav::NavigateToPoseFeedback, srf_nav::NavigateToPoseResult> go(context, srf_nav::NAVIGATE_TO_POSE_ACTION);
  decltype(go.send_goal({})) goal;
  const std::array<double, 3> to{10.7, 1.6, .7};
  double close = 9, over = -1;
  const auto start = std::chrono::steady_clock::now();
  for (int i = 0; i < 9000; ++i) {
    std::this_thread::sleep_until(start + std::chrono::milliseconds(10) * i);
    { std::lock_guard l(lock); t = i * .01; }
    world.step(.01);
    if (i % 2 == 0) { here(); msgs::Odometry o; o.header = {io.now(), "odom"}, o.child_frame_id = "base_link", o.pose.pose.position = {drone.pose.x, drone.pose.y, drone.z}, o.pose.pose.orientation = math::from_yaw(drone.pose.theta), o.twist.twist = drone.command(); io.publish("odom", o); }
    if (i % 20 == 0) io.publish("map_surface", cloud, QOS_SENSOR_DATA);
    if (i == 400) { srf_nav::NavigateToPoseGoal g; g.pose.header = {io.now(), "map"}, g.pose.pose.position = {to[0], to[1], to[2]}, g.pose.pose.orientation = math::from_yaw(0); goal = go.send_goal(g); std::lock_guard l(lock); std::fprintf(log, "G %.3f %.3f %.3f %.3f\n", t, to[0], to[1], to[2]); }
    if (i % 5 == 0) { std::lock_guard l(lock); std::fprintf(log, "J %.3f %.4f %.4f %.4f %.4f\n", t, drone.pose.x, drone.pose.y, drone.pose.theta, drone.z); }
    for (const auto& b : kWalls) close = std::min(close, std::hypot(std::max({b.x0 - drone.pose.x, 0., drone.pose.x - b.x1}), std::max({b.y0 - drone.pose.y, 0., drone.pose.y - b.y1}), std::max({b.z0 - drone.z, 0., drone.z - b.z1})));
    if (over < 0 && i > 500 && std::hypot(drone.pose.x - to[0], drone.pose.y - to[1], drone.z - to[2]) < .28) { over = t; std::lock_guard l(lock); std::fprintf(log, "E %.3f end\n", t); }
    if (over > 0 && t > over + 1) break;
  }
  std::fclose(log);
  std::fprintf(stderr, "%s %.1f s, 벽과 가장 가까울 때 %.2f m, 끝 %.2f %.2f %.2f\n", over > 0 ? "닿았다" : "못 갔다", over, close, drone.pose.x, drone.pose.y, drone.z);
  std::_Exit(over > 0 && close > .1 ? 0 : 1);
}
