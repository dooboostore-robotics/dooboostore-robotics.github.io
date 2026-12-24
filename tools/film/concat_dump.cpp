// 카메라 넷 (시뮬레이터) → concatenate_data 노드를 그대로 돌린 결과 → <out>/  (사용: concat_dump <out>)
// 카메라마다 찍는 때가 다르고 (0 · 20 · 50 · 70 ms) 로봇은 돌며 간다. 노드 둘: 움직임 보정 켬 (fixed_frame odom) · 끔 ("")
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <memory>
#include <string>
#include "srf_engine/cloud_io.hpp"
#include "srf_engine/context.hpp"
#include "srf_engine/math.hpp"
#include "srf_engine/time/time.hpp"
#include "srf_point_cloud/nodes/point_cloud_concatenate_node.hpp"
#include "srf_simulator/render/gpu_renderer.hpp"
#include "srf_simulator/render/scene_source.hpp"
#include "srf_simulator/robots/robotis/turtlebot3_waffle_pi/turtlebot3_waffle_pi.hpp"
#include "srf_simulator/worlds/coworking_world.hpp"
#include "srf_tf/tf_topics.hpp"
namespace sim = srf_simulator; namespace rd = sim::render; using namespace srf_engine;
using Points = std::vector<std::array<float, 3>>; using Colors = std::vector<std::array<std::uint8_t, 3>>;
constexpr double kPi = 3.14159265358979323846;
const char* kName[4] = {"front", "left", "rear", "right"}; const double kYaw[4] = {0, kPi / 2, kPi, -kPi / 2}, kLate[4] = {0, .02, .05, .07};
msgs::Transform tf(double x, double y, double z, double r, double p, double w) { msgs::Transform t; t.translation = {x, y, z}; t.rotation = math::from_rpy(r, p, w); return t; }
msgs::Transform mount(int i) { return math::compose(tf(.1 * std::cos(kYaw[i]), .1 * std::sin(kYaw[i]), .55, 0, .12, kYaw[i]), tf(0, 0, 0, -kPi / 2, 0, -kPi / 2)); }
rd::Pose pose(const msgs::Transform& t) { rd::Pose p; const msgs::Vector3 e[4] = {{0, 0, 0}, {1, 0, 0}, {0, 1, 0}, {0, 0, 1}}; msgs::Vector3 o = math::apply(t, e[0]); p.t = {o.x, o.y, o.z}; for (int k = 0; k < 3; ++k) { auto a = math::apply(t, e[k + 1]); p.r[0][k] = a.x - o.x; p.r[1][k] = a.y - o.y; p.r[2][k] = a.z - o.z; } return p; }
template <class V> void dump(const std::string& f, const V& v) { std::ofstream(f, std::ios::binary).write(reinterpret_cast<const char*>(v.data()), static_cast<std::streamsize>(v.size() * sizeof(v[0]))); }

int main(int, char** argv) {
  const std::string out = argv[1];
  sim::worlds::CoworkingWorld world(1);
  auto* bot = static_cast<sim::robots::robotis::TurtleBot3WafflePi*>(world.add(std::make_unique<sim::robots::robotis::TurtleBot3WafflePi>(), msgs::Pose2D{9, 5.3, .4}));
  auto clock = std::make_shared<SimulatedTimeSource>(0.0);
  Context::Options o; o.time_source = clock; Context context(o); Node io(context, "io");
  srf_tf::StaticTransformBroadcaster statics(io); srf_tf::TransformBroadcaster moving(io);
  std::vector<std::string> topics;
  for (int i = 0; i < 4; ++i) { msgs::TransformStamped s; s.header.frame_id = "base_link"; s.child_frame_id = kName[i]; s.transform = mount(i); statics.send_transform(s); topics.push_back(std::string("cam/") + kName[i]); }
  std::vector<msgs::PointCloud2> got[2]; Subscription<msgs::PointCloud2> sub[2]; std::unique_ptr<srf_point_cloud::PointCloudConcatenateNode> node[2];
  for (int k = 0; k < 2; ++k) { const std::string t = k ? "raw_points" : "points"; sub[k] = io.subscribe<msgs::PointCloud2>(t, [&got, k](const msgs::PointCloud2& m) { got[k].push_back(m); });
    node[k] = std::make_unique<srf_point_cloud::PointCloudConcatenateNode>(context, k ? "off" : "on", std::map<std::string, ParamValue>{{"input_topics", topics}, {"output_topic", t}, {"fixed_frame", std::string(k ? "" : "odom")}, {"timeout_sec", .09}}); }
  rd::Lighting light; light.key = .55F; light.fill = .15F; light.sky = {.62F, .62F, .64F}; light.ground = {.42F, .41F, .40F};
  rd::RenderOptions opt; opt.threads = 4; opt.vignette = 0; rd::Frame frame;
  std::ofstream meta(out + "/meta.json"); meta << "[";
  msgs::Twist cmd; std::map<int, msgs::Transform> at; double time = 0;
  const auto step = [&] { world.step(.01); time += .01; clock->set(time); const auto t = tf(bot->pose.x, bot->pose.y, 0, 0, 0, bot->pose.theta); at[int(std::lround(time * 100))] = t; msgs::TransformStamped s; s.header = {time, "odom"}; s.child_frame_id = "base_link"; s.transform = t; moving.send_transform(s); };
  for (int i = 0; i < 100; ++i) step();
  for (int f = 0; f < 61; ++f) {  // 0 번 = 서 있을 때 (크게), 그 뒤 6 초 = 돌며 간다
    if (f == 1) { cmd.linear.x = .2; cmd.angular.z = 1.2; bot->set_command(cmd); for (int i = 0; i < 100; ++i) step(); }
    const int w = f ? 212 : 640, h = f ? 120 : 360; std::vector<std::uint32_t> count; Points raw, truth; const int start = int(std::lround(time * 100)); int c = 0;
    for (int tick = 0; tick < 10; ++tick) {
      if (c < 4 && tick == int(std::lround(kLate[c] * 100))) {
        std::vector<rd::Instance> scene, ceiling; rd::add_basic_world_instances(world, scene, &ceiling);
        rd::Camera cam; cam.width = w; cam.height = h; cam.far = 9; cam.set_fov(87 * kPi / 180); const auto world_cam = math::compose(at[start + tick], mount(c)); cam.world_from_optical = pose(world_cam);
        const auto backend = rd::render_camera(cam, scene, light, frame, opt); if (!f) std::printf("%s %s\n", kName[c], backend.c_str());
        Points p; Colors rgb;
        for (int v = 0; v < h; ++v) for (int u = 0; u < w; ++u) { const auto i = std::size_t(v) * w + u; const double z = frame.depth_mm[i] * .001; if (z < .2 || z > 8.5) continue; p.push_back({float((u + .5 - cam.cx) / cam.fx * z), float((v + .5 - cam.cy) / cam.fy * z), float(z)}); rgb.push_back({frame.rgb[i * 3], frame.rgb[i * 3 + 1], frame.rgb[i * 3 + 2]}); }
        if (p.size() < std::size_t(w * h / 4)) { std::printf("EMPTY %d %s %zu\n", f, kName[c], p.size()); return 1; }
        for (const auto& q : p) { const auto a = math::apply(world_cam, msgs::Vector3{q[0], q[1], q[2]}); truth.push_back({float(a.x), float(a.y), float(a.z)}); }
        count.push_back(std::uint32_t(p.size())); raw.insert(raw.end(), p.begin(), p.end()); io.publish(topics[c], make_cloud(p, rgb, kName[c], time)); ++c;
      }
      step();
    }
    for (int i = 0; i < (f ? 0 : 20); ++i) step();
    if (got[0].size() != std::size_t(f + 1) || got[1].size() != std::size_t(f + 1)) { std::printf("frame %d: %zu %zu\n", f, got[0].size(), got[1].size()); return 1; }
    Points p[2]; Colors rgb; for (int k = 0; k < 2; ++k) { rgb.clear(); read_cloud(got[k][f], p[k], rgb); if (p[k].size() != raw.size()) { std::printf("count %zu %zu\n", p[k].size(), raw.size()); return 1; } }
    const auto base = at[int(std::lround(got[0][f].header.stamp * 100))]; double err[2] = {0, 0};
    for (int k = 0; k < 2; ++k) { std::vector<double> e; for (std::size_t i = 0; i < raw.size(); i += 7) { const auto a = math::apply(base, msgs::Vector3{p[k][i][0], p[k][i][1], p[k][i][2]}); e.push_back(std::hypot(a.x - truth[i][0], std::hypot(a.y - truth[i][1], a.z - truth[i][2]))); } std::nth_element(e.begin(), e.begin() + long(e.size() * 9 / 10), e.end()); err[k] = e[e.size() * 9 / 10]; }
    const std::string n = out + "/" + std::to_string(f); dump(n + ".on", p[0]); dump(n + ".off", p[1]); dump(n + ".rgb", rgb);
    meta << (f ? "," : "") << "{\"n\":[" << count[0] << "," << count[1] << "," << count[2] << "," << count[3] << "],\"base\":[" << base.translation.x << "," << base.translation.y << "," << math::yaw_of(base.rotation) << "],\"p90_mm\":[" << err[0] * 1000 << "," << err[1] * 1000 << "]}";
    if (f % 10 == 0) std::printf("%d points %zu p90 on %.2f mm off %.1f mm base %.2f %.2f\n", f, raw.size(), err[0] * 1000, err[1] * 1000, base.translation.x, base.translation.y);
  }
  meta << "]";
}
