// 시뮬레이터 영상: 월드 셋에서 로봇이 달리고, 카메라는 로봇 바로 뒤에서 솟아오른다. srf-simulator 의 렌더러가 그린 그대로다
//   sim_film <recycling|coworking|town> <w> <h> video > raw.rgb        sim_film <월드> <w> <h> <초> > still.rgb
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <memory>
#include <numbers>
#include <string>
#include <vector>
#include "srf_simulator/render/gpu_renderer.hpp"
#include "srf_simulator/render/scene_source.hpp"
#include "srf_simulator/robots/drone/drone.hpp"
#include "srf_simulator/robots/robotis/turtlebot3_manipulation/turtlebot3_manipulation.hpp"
#include "srf_simulator/worlds/coworking_world.hpp"
#include "srf_simulator/worlds/recycling_facility_world.hpp"
#include "srf_simulator/worlds/town_world.hpp"
namespace sim = srf_simulator;
namespace rd = srf_simulator::render;
namespace bots = srf_simulator::robots;
using Bot = bots::robotis::TurtleBot3Manipulation;
struct View { double x, y, z, az, el, dist; };  // 바라보는 점 · 방위 · 올려본 각 · 거리
struct Start { double x, y, yaw, v, w; };
constexpr double kSeconds = 4.4;

int main(int argc, char** argv) {
  const std::string name = argv[1], mode = argv[4];
  std::unique_ptr<sim::World> world; std::vector<Start> starts, drones; View a{}, b{};
  if (name == "coworking") world = std::make_unique<sim::worlds::CoworkingWorld>(1), starts = {{8.2, 5.3, 0.25, .22, 0}, {7.6, 7.4, -0.3, .2, .12}, {10.6, 8.6, 2.6, .2, 0}, {6.4, 3.6, 1.2, .2, -.1}}, a = {8.45, 5.4, .16, 3.75, .3, 1.7}, b = {9.6, 6.6, 0, 4.1, .62, 9.5};
  else if (name == "town") world = std::make_unique<sim::worlds::TownWorld>(), starts = {{-2.6, -.35, 0, .24, 0}, {.35, -3, 1.5708, .22, 0}, {3.4, .35, 3.1416, .22, 0}, {-.35, 3.4, -1.5708, .22, 0}}, drones = {{-1.6, .5, 0, .35, 0}, {1.6, 1.2, 2.2, .3, .3}}, a = {-2.2, -.3, .2, 3.5, .24, 1.75}, b = {.2, .1, .3, 4.0, .74, 10.5};
  else world = std::make_unique<sim::worlds::RecyclingFacilityWorld>(), starts = {{.55, .55, .6, .09, 0}}, a = {.68, .64, .16, 3.55, .42, 1.25}, b = {1.05, 1.0, .05, 4.1, .72, 3.0};
  std::vector<Bot*> robots; for (const auto& s : starts) robots.push_back(static_cast<Bot*>(world->add(std::make_unique<Bot>(), srf_engine::msgs::Pose2D{s.x, s.y, s.yaw})));
  std::vector<bots::Drone*> flying; for (const auto& s : drones) flying.push_back(static_cast<bots::Drone*>(world->add(std::make_unique<bots::Drone>(false, std::nullopt, 1.3), srf_engine::msgs::Pose2D{s.x, s.y, s.yaw})));
  const rd::RobotMesh mesh(robots[0]->urdf_path());
  const auto twist = [](const Start& s) { srf_engine::msgs::Twist t; t.linear.x = s.v; t.angular.z = s.w; return t; };
  rd::Lighting light; light.key = .62F, light.fill = .18F, light.sky = {.66F, .66F, .68F}, light.ground = {.44F, .43F, .42F}, light.background = {0, 0, 0};
  if (name == "town") light.background = {.38F, .58F, .85F}, light.key = .5F, light.fill = .12F;  // 하늘 · 흰 선이 날아가지 않게
  rd::RenderOptions options; options.threads = 6, options.vignette = 0;
  rd::Camera cam; cam.width = std::stoi(argv[2]), cam.height = std::stoi(argv[3]), cam.set_fov(cam.height > cam.width ? .72 : 1.0), cam.far = 90;
  const double tall = cam.height > cam.width ? 1.45 : 1.0;
  for (int i = 0; i < 150; ++i) world->step(.01);  // 가라앉고, 드론이 뜬다
  for (std::size_t i = 0; i < robots.size(); ++i) robots[i]->set_command(twist(starts[i]));
  for (std::size_t i = 0; i < flying.size(); ++i) flying[i]->set_command(twist(drones[i]));
  rd::Frame frame; int done = 0;
  for (int f = 0; f < static_cast<int>(kSeconds * 30); ++f) {
    const double t = f / 30.0; for (; done < t * 100; ++done) world->step(.01);
    if (mode != "video" && t + 1e-6 < std::stod(mode)) continue;
    std::vector<rd::Instance> scene, ceiling;
    if (const auto* source = dynamic_cast<const rd::SceneSource*>(world.get())) source->add_render_instances(scene); else rd::add_basic_world_instances(*world, scene, &ceiling);
    for (auto* r : robots) mesh.add_instances(r->pose, r->joint_positions(), scene);
    for (auto* d : flying) rd::add_visual_instances(d->state().visuals, -1, scene);
    const double q = std::clamp((t - .25) / (kSeconds - .1), 0., 1.), u = q * q * (3 - 2 * q), m = 1 - u;  // 끝까지 움직인다
    const double x = m * a.x + u * b.x, y = m * a.y + u * b.y, z = m * a.z + u * b.z, az = m * a.az + u * b.az, el = m * a.el + u * b.el, d = tall * std::exp(m * std::log(a.dist) + u * std::log(b.dist));
    cam.world_from_optical = rd::Pose::scale_free_look({x + std::cos(az) * std::cos(el) * d, y + std::sin(az) * std::cos(el) * d, z + std::sin(el) * d}, {x, y, z});
    rd::render_camera(cam, scene, light, frame, options);
    std::fwrite(frame.rgb.data(), 1, frame.rgb.size(), stdout);
    if (mode != "video") break;
  }
}
