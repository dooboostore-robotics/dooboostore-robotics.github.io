// 트윈 영상 뒷부분: twin-meter 가 저장한 것 (artifacts/twin-meter/<날짜_시각>) 을 시뮬레이터가 여는 그대로 열어 (examples/twin/simulator/app.cpp: world.yaml + 잰 몸) 물리로 몬다.
//   load_film <저장한 폴더> <configs/app.yaml> <로봇이 다녔던 자취 body.log> <w> <h> video|<초> > raw.rgb
// 끝에 바라보는 점은 그 방의 한가운데 (world.yaml 의 hit 상자들). 가는 길은 잴 때 다닌 자취를 뒤따른다 (순수 추종). 카메라는 로봇 뒤에서 따라가다 끝에 솟는다
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <fstream>
#include <memory>
#include <sstream>
#include <string>
#include <vector>

#include "simulator/world/measured.hpp"
#include "srf_simulator/render/gpu_renderer.hpp"
#include "srf_simulator/render/scene_source.hpp"
#include "srf_simulator/robots/wheeled_robot.hpp"
#include "srf_simulator/world.hpp"

namespace sim = srf_simulator;
namespace rd = srf_simulator::render;
constexpr double kSeconds = 11.0, kPace = 2.0, kFrom = 130, kSettle = 1.0;  // 영상의 초 · 배속 · 자취에서 시작하는 시각

int main(int argc, char** argv) {
  const std::string dir = argv[1], mode = argv[6];
  const auto config = srf_engine::AppConfig::load(argv[2]);
  const auto packages = sim::with_simulator_package(config.packages());
  auto setup = sim::WorldConfig::load(dir + "/world/world.yaml", packages);
  auto& robot = setup.robots.front();
  const auto known = twin_test::MeasuredBody::load(dir);
  if (!known) return std::fprintf(stderr, "잰 몸이 없다\n"), 1;
  const std::string urdf = std::filesystem::absolute(dir + "/film_robot.urdf").string();
  known->write(twin_test::read_robot_urdf(config), robot, "camera_rgb_optical_frame", urdf);
  const auto body = std::find_if(setup.objects.begin(), setup.objects.end(), [&](const auto& o) { return o.name == robot.object; });
  body->urdf = urdf;
  robot.drive->wheel_radius = known->wheel_radius(), robot.drive->wheel_separation = known->wheel_separation();

  std::vector<std::array<double, 2>> way;
  { std::ifstream in(argv[3]); std::string line; while (std::getline(in, line)) { std::istringstream s(line); double t, x, y; if (s >> t >> x >> y && t > kFrom && (way.empty() || std::hypot(x - way.back()[0], y - way.back()[1]) > .03)) way.push_back({x, y}); } }
  if (way.size() < 50) return std::fprintf(stderr, "자취가 없다\n"), 1;
  body->pose = {way[0][0], way[0][1], 0, 0, 0, std::atan2(way[8][1] - way[0][1], way[8][0] - way[0][0])};

  sim::World world(setup, [](const sim::ObjectConfig& body, const sim::RobotConfig& robot) { return std::make_unique<sim::robots::WheeledRobot>(body, robot); });
  auto& bot = dynamic_cast<sim::robots::WheeledRobot&>(*world.find(robot.object));
  const rd::RobotMesh mesh(urdf, packages);
  rd::Lighting light; light.key = .3F, light.fill = .1F, light.sky = {.42F, .42F, .43F}, light.ground = {.3F, .3F, .3F}, light.background = {0, 0, 0};
  rd::Lighting bright = light; bright.key = 1.6F, bright.fill = .7F, bright.sky = {1.7F, 1.7F, 1.75F}, bright.ground = {1.1F, 1.1F, 1.1F};  // 검은 로봇만 밝게
  rd::RenderOptions options; options.threads = 6, options.vignette = 0;
  rd::Camera cam; cam.width = std::stoi(argv[4]), cam.height = std::stoi(argv[5]); const bool tall = cam.height > cam.width; cam.set_fov(tall ? .8 : 1.0), cam.far = 60;
  for (int i = 0; i < static_cast<int>(kSettle * 100); ++i) world.step(.01);

  std::size_t near = 0; double az = bot.pose.theta + M_PI, worst = 0; rd::Vec3 look{bot.pose.x, bot.pose.y, .1};
  rd::Frame room_frame, robot_frame; int done = 0;
  for (int f = 0; f < static_cast<int>(kSeconds * 30); ++f) {
    const double t = f / 30.0;
    for (; done < t * kPace * 100; ++done) {
      double best = 1e9; const std::size_t from = near;
      for (std::size_t k = from; k < std::min(way.size(), from + 15); ++k) if (const double d = std::hypot(way[k][0] - bot.pose.x, way[k][1] - bot.pose.y); d < best) best = d, near = k;
      worst = std::max(worst, best);
      const auto& to = way[std::min(way.size() - 1, near + 9)];
      const double turn = std::remainder(std::atan2(to[1] - bot.pose.y, to[0] - bot.pose.x) - bot.pose.theta, 2 * M_PI);
      srf_engine::msgs::Twist command; command.angular.z = std::clamp(2.5 * turn, -1.6, 1.6), command.linear.x = .26 * std::max(0., std::cos(turn));
      bot.set_command(command), world.step(.01);
      az += std::remainder(bot.pose.theta + M_PI + .35 - az, 2 * M_PI) * .012;
      look.x += (bot.pose.x - look.x) * .06, look.y += (bot.pose.y - look.y) * .06;
    }
    if (mode != "video" && t + 1e-6 < std::stod(mode)) continue;
    const double q = std::clamp((t - 7.6) / 3.0, 0., 1.), u = q * q * (3 - 2 * q);
    const rd::Vec3 at{(1 - u) * look.x + u * -0.84, (1 - u) * look.y + u * -0.15, .1};
    const double el = .5 + .5 * u, d = (tall ? 1.25 : 1.0) * std::exp((1 - u) * std::log(1.7) + u * std::log(tall ? 7.6 : 6.6));
    cam.world_from_optical = rd::Pose::scale_free_look({at.x + std::cos(az) * std::cos(el) * d, at.y + std::sin(az) * std::cos(el) * d, at.z + std::sin(el) * d}, at);
    std::vector<rd::Instance> room, own; rd::add_basic_world_instances(world, room);
    std::erase_if(room, [](const rd::Instance& i) { if (!i.mesh) return false; float wide = 0; for (const auto& tri : i.mesh->positions) for (const auto& v : tri) wide = std::max({wide, std::abs(v.x), std::abs(v.y)}); return wide > 12; });  // 방 밖의 끝없는 바닥
    mesh.add_instances(bot.pose, bot.joint_positions(), own);
    rd::render_camera(cam, room, light, room_frame, options), rd::render_camera(cam, own, bright, robot_frame, options);
    for (std::size_t k = 0; k < robot_frame.depth_mm.size(); ++k)
      if (const auto a = robot_frame.depth_mm[k], b = room_frame.depth_mm[k]; a != 0 && (b == 0 || a < b + 15)) for (int j = 0; j < 3; ++j) room_frame.rgb[3 * k + j] = robot_frame.rgb[3 * k + j];
    std::fwrite(room_frame.rgb.data(), 1, room_frame.rgb.size(), stdout);
    if (mode != "video") break;
  }
  std::fprintf(stderr, "바퀴 %.2f mm · 바퀴 사이 %.1f mm · 자취에서 가장 멀 때 %.3f m · %zu/%zu\n", 1e3 * known->wheel_radius(), 1e3 * known->wheel_separation(), worst, near, way.size());
}
