// 메인 페이지의 시뮬레이터 영상: 아틀라스의 얼굴에서 시작해 카메라가 빠지면 로봇이 줄지어 서 있고, 앞에서 뒤로 물결치듯 다 같이 움직인다
//   robots_film <srf-simulator 의 data 폴더> <w> <h> video > raw.rgb      마지막 인자가 "0.5,6,11" 이면 그 초의 그림만
//   로봇은 모두 한 월드의 물리 안에 서 있고, 여기서는 관절의 목표만 준다. 묶는 법: README.md
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <fstream>
#include <map>
#include <memory>
#include <sstream>
#include <string>
#include <vector>
#include "srf_simulator/render/gpu_renderer.hpp"
#include "srf_simulator/render/scene_source.hpp"
#include "srf_simulator/robots/arm_robot.hpp"
#include "srf_simulator/robots/flying_robot.hpp"
namespace sim = srf_simulator; namespace rd = sim::render; namespace bots = sim::robots;
struct Place { std::string kind; double x, y; };
double smooth(double a, double b, double x) { x = std::clamp((x - a) / (b - a), 0., 1.); return x * x * (3 - 2 * x); }
constexpr double kSeconds = 12;

int main(int argc, char** argv) {
  const std::string data = argv[1], mode = argv[4];
  // 앞을 보는 쪽 = -y. 맨 앞 가운데가 아틀라스
  std::vector<Place> places{{"atlas", 0, -1.6}, {"spot", -1.25, -1.25}, {"spot_arm", 1.25, -1.25}, {"go2", -2.3, -.9}, {"go2", 2.3, -.9}};
  const std::vector<std::vector<std::string>> rows{{"panda", "g1", "h1", "openarm", "h1", "g1", "panda"}, {"ur5e", "spot", "atlas", "g1", "h1", "g1", "atlas", "spot_arm", "ur5e"}, {"openarm", "h1", "g1", "atlas", "openarm", "atlas", "g1", "h1", "openarm"}, {"ur5e", "atlas", "h1", "spot", "g1", "atlas", "g1", "spot", "h1", "atlas", "ur5e"}, {"atlas", "g1", "openarm", "h1", "atlas", "spot_arm", "atlas", "h1", "openarm", "g1", "atlas"}, {"h1", "atlas", "g1", "ur5e", "h1", "atlas", "h1", "ur5e", "g1", "atlas", "h1"}};
  for (std::size_t r = 0; r < rows.size(); ++r) for (std::size_t c = 0; c < rows[r].size(); ++c) places.push_back({rows[r][c], (double(c) - double(rows[r].size() - 1) / 2) * 1.25, .35 + 1.5 * double(r)});
  for (int i = 0; i < 9; ++i) places.push_back({"skydio_x2", (i - 4) * 1.35, .9 + 1.1 * (i % 3)});
  std::ostringstream yaml; yaml << "objects:\n";
  for (int i = -9; i < 10; ++i) for (int j = -5; j < 9; ++j) yaml << "  f" << i + 9 << "_" << j + 5 << ": {body_type: static, shape: box, size: [2, 2, 0.02], pose: {x: " << i * 2 << ", y: " << j * 2 << ", z: -0.018}, color: [0.035, 0.037, 0.042], roughness: 0.55}\n";
  yaml << "robots:\n";
  for (std::size_t i = 0; i < places.size(); ++i) { const auto& p = places[i]; yaml << "  r" << i << ": {extends: package://srf_simulator/robots/" << p.kind << ".yaml, pose: {x: " << p.x << ", y: " << p.y << ", yaw: -1.5708}" << (p.kind == "ur5e" ? ", objects: {upper_arm_link: {joint: {position: -1.95}}, forearm_link: {joint: {position: 1.9}}, wrist_1_link: {joint: {position: -1.5}}, wrist_2_link: {joint: {position: -1.57}}}" : "") << "}\n"; }
  const std::string file = std::string(argv[0]) + ".yaml"; std::ofstream(file) << yaml.str();
  sim::Paths paths; paths.packages["srf_simulator"] = data;
  sim::World world(sim::WorldConfig::load(file, paths), [](const sim::RobotConfig& robot) { return bots::make_robot(robot); });

  struct Mover { bots::ArmRobot* arm = nullptr; bots::FlyingRobot* fly = nullptr; sim::SimulatorRobot* robot = nullptr; std::shared_ptr<rd::RobotMesh> mesh; Place at; std::vector<std::string> names; std::vector<double> rest; };
  std::vector<Mover> movers; std::map<std::string, std::shared_ptr<rd::RobotMesh>> meshes;  // 같은 로봇은 메시를 한 번만 읽는다
  for (std::size_t i = 0; i < places.size(); ++i) { Mover m; m.robot = dynamic_cast<sim::SimulatorRobot*>(world.find("r" + std::to_string(i))); m.arm = dynamic_cast<bots::ArmRobot*>(m.robot); m.fly = dynamic_cast<bots::FlyingRobot*>(m.robot); m.at = places[i]; auto& mesh = meshes[m.at.kind]; if (!mesh) { const auto config = m.robot->config(); mesh = std::make_shared<rd::RobotMesh>(config.object.urdf, config.object.packages); std::fprintf(stderr, "%s %zu triangles\n", m.at.kind.c_str(), mesh->triangle_count()); } m.mesh = mesh; movers.push_back(m); }
  for (int i = 0; i < 100; ++i) world.step(.01);  // 가라앉는다. 드론은 fly.altitude 에서 기다린다
  for (auto& m : movers) if (m.arm) { m.arm->set_manual_arm(false); m.names = m.arm->arm_joints(); m.rest = m.arm->arm_target(); const auto now = m.arm->joint_positions(); for (std::size_t k = 0; k < m.names.size() && k < m.rest.size(); ++k) if (const auto f = now.find(m.names[k]); f != now.end()) m.rest[k] = f->second; }

  const auto command = [&](double t) {
    for (auto& m : movers) {
      const double wait = .11 * std::hypot(m.at.x, m.at.y + 1.6), s = t - 4.3 - wait;  // 앞에서 뒤로 물결
      if (m.fly) { srf_engine::msgs::Twist v; v.linear.z = s > 1.0 && s < 6 ? .5 : 0; v.angular.z = s > 1.0 ? .5 : 0; m.fly->set_command(v); continue; }
      if (!m.arm) continue;
      const double up = smooth(0, 1.1, s) - .75 * smooth(2.0, 2.9, s) + .75 * smooth(3.4, 4.4, s), sway = std::sin(1.5 * std::max(0., s)) * smooth(0, 1, s);  // 들고, 내리고, 다시 든다
      auto q = m.rest; const auto& k = m.at.kind;
      const auto set = [&](const std::string& name, double to, double part) { for (std::size_t i = 0; i < m.names.size() && i < q.size(); ++i) if (m.names[i] == name) q[i] = m.rest[i] + (to - m.rest[i]) * part; };
      const auto add = [&](const std::string& name, double by) { for (std::size_t i = 0; i < m.names.size() && i < q.size(); ++i) if (m.names[i] == name) q[i] = m.rest[i] + by; };
      if (k == "atlas" || k == "h1") { for (const char* side : {"left", "right"}) { const double out = side[0] == 'l' ? 1 : -1; add(std::string(side) + "_shoulder_roll", 2.6 * out * up); set(std::string(side) + "_elbow", k == "atlas" ? -.25 : 1.2, up); } }
      if (k == "atlas") { if (m.at.y < -1) { set("neck_yaw", 0, 1); add("neck_yaw", .55 * (1 - smooth(.6, 1.7, t))); add("neck_pitch", .28 * (1 - smooth(.6, 1.7, t))); } }
      if (k == "g1") for (const char* side : {"left", "right"}) { const double out = side[0] == 'l' ? 1 : -1; add(std::string(side) + "_shoulder_roll_joint", 2.0 * out * up); }
      if (k == "spot" || k == "spot_arm") for (const char* leg : {"fl", "fr", "hl", "hr"}) { const double front = leg[0] == 'f' ? 1 : -.7; add(std::string(leg) + "_hy", -.22 * up * front); add(std::string(leg) + "_kn", .42 * up * front); }
      if (k == "spot_arm") { set("arm_sh1", -1.75, up); set("arm_el0", 1.0, up); add("arm_wr0", .4 * sway); add("arm_sh0", .35 * sway); }
      if (k == "go2") for (const char* leg : {"FL", "FR", "RL", "RR"}) { const double front = leg[0] == 'F' ? 1 : -.7; add(std::string(leg) + "_thigh_joint", -.25 * up * front); add(std::string(leg) + "_calf_joint", .5 * up * front); }
      if (k == "ur5e") { add("shoulder_pan", .7 * sway); set("shoulder_lift", -1.57, up); set("elbow", .5, up); }
      if (k == "panda") { add("joint1", .7 * sway); set("joint2", -.1, up); set("joint4", -.7, up); }
      if (k == "openarm") for (const char* side : {"left", "right"}) { const double out = side[0] == 'l' ? -1 : 1; set("openarm_" + std::string(side) + "_joint2", .75 * out, up); set("openarm_" + std::string(side) + "_joint4", 1.9, up); }
      m.arm->set_controller_arm_target(q);
    }
  };

  std::vector<double> wanted; if (mode == "video") for (int f = 0; f < int(kSeconds * 30); ++f) wanted.push_back(f / 30.0); else { std::istringstream s(mode); for (std::string v; std::getline(s, v, ',');) wanted.push_back(std::stod(v)); }
  rd::Lighting light; light.key_direction = {-.45, .75, -.75}, light.key = 1.15F, light.fill_direction = {.8, -.2, -.35}, light.fill = .55F, light.sky = {.42F, .43F, .46F}, light.ground = {.16F, .16F, .18F}, light.background = {.012F, .013F, .016F};
  rd::RenderOptions options; options.threads = 8, options.vignette = 0; rd::Frame frame; rd::Camera cam; cam.width = std::stoi(argv[2]), cam.height = std::stoi(argv[3]), cam.far = 60; const bool tall = cam.height > cam.width; cam.set_fov(tall ? .74 : .95);
  int done = 0;
  for (const double t : wanted) {
    for (; done < t * 100; ++done) command(done * .01), world.step(.01);
    std::vector<rd::Instance> scene; std::vector<sim::RobotVisual> floor;
    for (const auto& object : world.objects()) if (!dynamic_cast<sim::SimulatorRobot*>(object.get())) object->visuals(floor);
    rd::add_visual_instances(floor, -1, scene);
    for (const auto& m : movers) m.mesh->add_instances(*m.robot, m.robot->state().joints, scene);
    const double u = smooth(1.5, 6.2, t), m = 1 - u, late = smooth(6.2, 12, t);
    const double az = -1.5708 + .42 * m - .30 * u + .55 * late, el = .0 * m + .15 * u + .16 * late, d = std::exp(m * std::log(tall ? 1.25 : 1.05) + u * std::log(7.4)) + (tall ? .6 : 1.4) * late;
    const double x = 0, y = -1.6 * m + .5 * u, z = 1.77 * m + 1.05 * u;
    cam.world_from_optical = rd::Pose::scale_free_look({x + std::cos(az) * std::cos(el) * d, y + std::sin(az) * std::cos(el) * d, z + std::sin(el) * d}, {x, y, z});
    rd::render_camera(cam, scene, light, frame, options); std::fwrite(frame.rgb.data(), 1, frame.rgb.size(), stdout); std::fflush(stdout);
  }
  // 넘어진 로봇이 있으면 못 쓰는 그림이다
  int fallen = 0;
  for (const auto& m : movers) if (m.arm) { const auto& o = m.robot->orientation; if (1 - 2 * (o[1] * o[1] + o[2] * o[2]) < .9) ++fallen, std::fprintf(stderr, "%s (%.2f, %.2f) fell over\n", m.at.kind.c_str(), m.at.x, m.at.y); }
  return fallen ? 1 : 0;
}
