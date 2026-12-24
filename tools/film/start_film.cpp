// 시작 영상: 분리수거 미션 기록 (start_track.py 가 만든 프레임별 자세) 을 srf-simulator 의 렌더러로 그린다
//   start_film <start.txt> <로봇.urdf> <w> <h> video > raw.rgb        마지막 인자에 "3.2,6" 처럼 초를 주면 그 장면만
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <fstream>
#include <memory>
#include <numbers>
#include <sstream>
#include <string>
#include <vector>
#include "srf_simulator/objects/coca_cola_can/coca_cola_can.hpp"
#include "srf_simulator/objects/emong_carton/emong_carton.hpp"
#include "srf_simulator/objects/pokemon_soda_bottle/pokemon_soda_bottle.hpp"
#include "srf_simulator/render/gpu_renderer.hpp"
#include "srf_simulator/render/scene_source.hpp"
#include "srf_simulator/worlds/recycling_facility_world.hpp"
namespace sim = srf_simulator;
namespace rd = srf_simulator::render;
struct Row { double film, t, x, y, yaw, q1, q2, q3, q4, grip, left, right, cx, cy, cz, cyaw, held, vx, vy, vz, az, el, dist; };
constexpr double kRadius = sim::CocaColaCan::kDiameter / 2, kLength = sim::CocaColaCan::kCrushedHeight;

rd::Pose lying(double x, double y, double z, double yaw) {  // 캔의 가운데가 (x, y), 옆으로 누운 자세. 돌려주는 것은 바닥 가운데 원점의 자세
  return rd::Pose::translation(x, y, z + kRadius) * rd::Pose::yaw(yaw) * rd::Pose::axis_angle({0, 1, 0}, std::numbers::pi / 2) * rd::Pose::translation(0, 0, -kLength / 2);
}

int main(int argc, char** argv) {
  std::vector<Row> rows; std::ifstream in(argv[1]);
  for (std::string line; std::getline(in, line);) { std::istringstream s(line); Row r{}; for (double* v = &r.film; v <= &r.dist; ++v) s >> *v; rows.push_back(r); }
  const std::string mode = argv[5]; std::vector<int> wanted;
  if (mode == "video") for (std::size_t i = 0; i < rows.size(); ++i) wanted.push_back(static_cast<int>(i));
  else { std::istringstream s(mode); for (std::string v; std::getline(s, v, ',');) wanted.push_back(static_cast<int>(std::stod(v) * 30)); }

  sim::worlds::RecyclingFacilityWorld world;  // 상자 자리는 기록의 truth.obstacles
  world.add_obstacle(1.3772, 1.2827, -.6864), world.add_obstacle(1.392, .7692, -.86);
  for (int i = 0; i < 50; ++i) world.step(.01);
  std::vector<rd::Instance> still, can_parts; world.add_render_instances(still);
  const auto put = [](const sim::WorldObject& object, std::vector<rd::Instance>& out) { std::vector<sim::RobotVisual> visuals; object.visuals(visuals); rd::add_visual_instances(visuals, -1, out); };
  sim::PokemonSodaBottle bottle(false, true, 0, 1); bottle.pose = {1.4711, .9488, -.86}; put(bottle, still);
  sim::EmongCarton carton(sim::EmongCarton::Flavor::Matcha, false, 1); carton.pose = {1.9405, 1.244, -2.143}; put(carton, still);
  put(sim::CocaColaCan(true, 3), can_parts);
  std::erase_if(can_parts, [](const rd::Instance& i) { return i.material.blend == rd::Blend::Multiply; });  // 바닥에 세운 물건의 접촉 그림자

  rd::RobotMesh mesh{std::string(argv[2])}; mesh.hide_link("end_effector_link");
  const auto joints = [](const Row& r) { return std::map<std::string, double>{{"joint1", r.q1}, {"joint2", r.q2}, {"joint3", r.q3}, {"joint4", r.q4}, {"gripper_left_joint", r.grip}, {"gripper_right_joint", r.grip}, {"wheel_left_joint", r.left}, {"wheel_right_joint", r.right}}; };
  rd::Lighting light; light.key = .74F, light.fill = .42F, light.sky = {.92F, .94F, 1.0F}, light.ground = {.60F, .59F, .57F}, light.background = {0, 0, 0};
  rd::RenderOptions options; options.threads = 6, options.vignette = 0;
  rd::Camera cam; cam.width = std::stoi(argv[3]), cam.height = std::stoi(argv[4]), cam.set_fov(cam.height > cam.width ? .72 : 1.0), cam.far = 60;
  const double tall = cam.height > cam.width ? 1.08 : 1.0;
  rd::Pose in_hand, last; int freed = -1; std::vector<double> drift; bool was = false; std::size_t next = 0; rd::Frame frame;
  for (std::size_t f = 0; f < rows.size() && next < wanted.size(); ++f) {
    const Row& r = rows[f]; const auto q = joints(r); const sim::render::Pose hand = mesh.link_pose("link5", {r.x, r.y, r.yaw}, q);
    rd::Pose can = lying(r.cx, r.cy, r.cz, r.cyaw);
    if (r.held != 0 && !was) in_hand = hand.inverse() * lying(rows[f - 1].cx, rows[f - 1].cy, 0, rows[f - 1].cyaw);  // 잡은 순간의 자세 그대로 손에 붙는다
    if (r.held != 0) { can = last = hand * in_hand; const auto c = can.apply({0, 0, kLength / 2}); if (f > 0 && std::hypot(r.x - rows[f - 1].x, r.y - rows[f - 1].y) + std::abs(r.yaw - rows[f - 1].yaw) < 2e-4 && std::abs(r.q2 - rows[f - 1].q2) < 2e-3) drift.push_back(std::hypot(c.x - r.cx, c.y - r.cy)); }  // 기록이 초당 4번이라 멈춰 있을 때만 견준다
    if (r.held == 0 && was) freed = static_cast<int>(f);
    if (freed >= 0 && f < static_cast<std::size_t>(freed) + 5) { const double u = (f - freed + 1) / 5.0; const auto a = last.apply({0, 0, kLength / 2}); const double yaw = std::atan2(last.r[1][2], last.r[0][2]); can = lying(a.x + (r.cx - a.x) * u, a.y + (r.cy - a.y) * u, (a.z - kRadius) * (1 - u * u), yaw); last = u < 1 ? last : can; }
    else if (freed >= 0) can = last;  // 통 안에서 멈춘다
    was = r.held != 0;
    if (static_cast<int>(f) != wanted[next]) continue;
    ++next;
    auto scene = still; mesh.add_instances({r.x, r.y, r.yaw}, q, scene);
    for (auto part : can_parts) { part.pose = can * part.pose; scene.push_back(part); }
    const double d = r.dist * tall;
    cam.world_from_optical = rd::Pose::scale_free_look({r.vx + std::cos(r.az) * std::cos(r.el) * d, r.vy + std::sin(r.az) * std::cos(r.el) * d, r.vz + std::sin(r.el) * d}, {r.vx, r.vy, r.vz});
    rd::render_camera(cam, scene, light, frame, options);
    std::fwrite(frame.rgb.data(), 1, frame.rgb.size(), stdout);
  }
  std::ranges::sort(drift);
  if (!drift.empty()) std::fprintf(stderr, "멈춰 있을 때 손에 붙인 캔과 기록된 캔의 거리 mm: 중앙 %.1f · 최대 %.1f (%zu 장)\n", drift[drift.size() / 2] * 1e3, drift.back() * 1e3, drift.size());
}
