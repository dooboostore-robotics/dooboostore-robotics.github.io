// IMU 셋 (흉내) → imu_merge 노드를 그대로 돌린 결과 → imu.json  (사용: imu_dump > data/imu.json)
// 손에 든 몸의 정해 둔 움직임. 센서마다 붙은 자리 · 각도 · 빈도 · 잡음이 다르다 (값은 srf-imu 시험의 폰 50 Hz · 보드 20 Hz · 다른 폰 100 Hz)
// 4–7 초: 보드가 끊긴다.  10–13 초: 다른 폰이 rad/s 대신 deg/s 를 보낸다
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <memory>
#include <random>
#include <vector>
#include "srf_engine/context.hpp"
#include "srf_engine/math.hpp"
#include "srf_engine/time/time.hpp"
#include "srf_imu/nodes/imu_merge_node.hpp"
#include "srf_tf/tf_topics.hpp"
using namespace srf_engine; using msgs::Vector3; constexpr double kG = 9.80665;
msgs::Transform body(double t) { const auto s = [t](double a, double hz, double p) { return a * std::sin(2 * math::kPi * hz * t + p); }; return {{s(.8, .2, 0) + s(.02, 1.8, 1), s(.5, .3, .5), 1.2 + s(.03, 1.9, .2)}, math::from_rpy(s(.15, .9, .3), s(.12, 1.3, 1.1), s(1.2, .15, 0) + s(.1, 1.1, .4))}; }
struct Truth { Vector3 gyro, accel; };
Truth truth(double t, const msgs::Transform& at = {}) { constexpr double h = 1e-3; const auto a = math::compose(body(t - h), at), b = math::compose(body(t), at), c = math::compose(body(t + h), at); auto q = math::multiply(math::conjugate(a.rotation), c.rotation); if (q.w < 0) q = {-q.x, -q.y, -q.z, -q.w}; const double k = 1 / h;
  const Vector3 f{(c.translation.x - 2 * b.translation.x + a.translation.x) / (h * h), (c.translation.y - 2 * b.translation.y + a.translation.y) / (h * h), (c.translation.z - 2 * b.translation.z + a.translation.z) / (h * h) + kG}; return {{k * q.x, k * q.y, k * q.z}, math::rotate(math::conjugate(b.rotation), f)}; }
struct Sensor { const char* name; msgs::Transform at; double rate, delay, gyro, accel; };
struct Sent { double arrival; int k; msgs::Imu imu; };
int main() {
  auto clock = std::make_shared<SimulatedTimeSource>(0.0); Context::Options o; o.time_source = clock; Context context(o); Node io(context, "io"); srf_tf::StaticTransformBroadcaster statics(io);
  const Sensor sensors[3] = {{"phone", {{.1, .05, .1}, math::from_rpy(.3, -.2, 1.2)}, 50, .004, .03, .1}, {"board", {{-.05, 0, .02}, math::from_rpy(0, 0, math::kPi / 2)}, 20, .015, .05, .15}, {"phone2", {{0, -.1, .15}, math::from_rpy(-1.2, .4, .1)}, 100, .008, .06, .2}};
  std::vector<std::string> topics; for (const auto& s : sensors) { msgs::TransformStamped t; t.header.frame_id = "base_link"; t.child_frame_id = s.name; t.transform = s.at; statics.send_transform(t); topics.push_back(std::string(s.name) + "/imu"); }
  std::vector<msgs::Imu> out; auto sub = io.subscribe<msgs::Imu>("imu/data", [&](const msgs::Imu& m) { out.push_back(m); });
  srf_imu::ImuMergeNode node(context, "imu_merge", {{"input_topics", topics}});
  std::vector<Sent> all; std::mt19937 rng(7); std::normal_distribution<double> n; std::vector<std::array<double, 2>> in[3];
  for (int k = 0; k < 3; ++k) { const auto& s = sensors[k]; for (double t = .0037 * (k + 1); t < 16; t += 1 / s.rate) { if (k == 1 && t > 4 && t < 7) continue; const double unit = k == 2 && t > 10 && t < 13 ? 180 / math::kPi : 1; auto r = truth(t, s.at); const auto v = [&](Vector3 a, double g, double u) { return Vector3{u * (a.x + g * n(rng)), u * (a.y + g * n(rng)), u * (a.z + g * n(rng))}; };
    msgs::Imu m; m.header = {t, s.name}; m.angular_velocity = v(r.gyro, s.gyro, unit); m.linear_acceleration = v(r.accel, s.accel, 1); for (int i : {0, 4, 8}) m.angular_velocity_covariance[i] = s.gyro * s.gyro, m.linear_acceleration_covariance[i] = s.accel * s.accel; all.push_back({t + s.delay, k, m}); in[k].push_back({t, math::rotate(s.at.rotation, m.angular_velocity).z}); } }
  std::stable_sort(all.begin(), all.end(), [](const Sent& a, const Sent& b) { return a.arrival < b.arrival; });
  for (const auto& s : all) { clock->set(std::max(clock->now(), s.arrival)); io.publish(topics[s.k], s.imu); }
  std::printf("{\"in\":["); for (int k = 0; k < 3; ++k) { std::printf(k ? ",[" : "["); for (std::size_t i = 0; i < in[k].size(); ++i) std::printf("%s[%.4f,%.4f]", i ? "," : "", in[k][i][0], in[k][i][1]); std::printf("]"); }
  std::printf("],\"out\":["); double e = 0, w = 0, gap = 0, last = 0; std::size_t c = 0; for (std::size_t i = 0; i < out.size(); ++i) { const double t = out[i].header.stamp, d = out[i].angular_velocity.z - truth(t).gyro.z; if (t > 1) { e += d * d; ++c; w = std::max(w, std::abs(d)); gap = std::max(gap, t - last); } last = t; std::printf("%s[%.4f,%.4f]", i ? "," : "", t, out[i].angular_velocity.z); }
  double b = 0; std::size_t bn = 0; for (const auto& p : in[0]) { const double d = p[1] - truth(p[0]).gyro.z; b += d * d; ++bn; }
  std::printf("],\"pose\":["); for (int i = 0; i <= 800; ++i) { const auto p = body(i * .02); std::printf("%s[%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f]", i ? "," : "", p.translation.x, p.translation.y, p.translation.z, p.rotation.x, p.rotation.y, p.rotation.z, p.rotation.w); }
  std::printf("]}\n"); std::fprintf(stderr, "out %zu rms %.4f worst %.4f longest gap %.3f s | best input rms %.4f\n", out.size(), std::sqrt(e / double(c)), w, gap, std::sqrt(b / double(bn)));
}
