// 자율주행과 사람이 함께 낸 명령 → twist_mux 노드가 고른 것으로 시뮬레이터의 로봇을 몬다 → mux.json
// 자율주행 (10) 은 늘 앞의 벽 쪽 목표로 가려 하고, 사람 (100) 은 3.2–6.4 초에만 손을 댄다. 두 명령은 정해 둔 것, 고르는 것은 노드다
#include <cmath>
#include <cstdio>
#include <memory>
#include <vector>
#include "srf_engine/context.hpp"
#include "srf_engine/math.hpp"
#include "srf_engine/time/time.hpp"
#include "srf_mux/nodes/twist_mux_node.hpp"
#include "srf_simulator/robots/robotis/turtlebot3_manipulation/turtlebot3_manipulation.hpp"
#include "srf_simulator/world.hpp"
using namespace srf_engine; namespace sim = srf_simulator;
int main() {
  auto clock = std::make_shared<SimulatedTimeSource>(0.0); Context::Options o; o.time_source = clock; Context context(o); Node io(context, "io");
  sim::World world; world.enable_physics(); auto* bot = static_cast<sim::robots::robotis::TurtleBot3Manipulation*>(world.add(std::make_unique<sim::robots::robotis::TurtleBot3Manipulation>(), msgs::Pose2D{0, 0, 0}));
  srf_mux::TwistMuxNode mux(context, "twist_mux", {{"topics", std::vector<std::string>{"navigation", "teleop"}}, {"navigation.topic", std::string("cmd_vel_nav")}, {"navigation.priority", std::int64_t(10)}, {"teleop.topic", std::string("cmd_vel_teleop")}, {"teleop.priority", std::int64_t(100)}, {"cmd_vel_out", std::string("cmd_vel")}});
  auto sub = io.subscribe<msgs::Twist>("cmd_vel", [&](const msgs::Twist& t) { bot->set_command(t); });
  const auto gx = 3.6; double t = 0; std::printf("[");
  for (int i = 0; i < 1500; ++i) {
    msgs::Twist nav, man; if (i % 5 == 0) {  // 20 Hz
      double e = std::atan2(0 - bot->pose.y, std::max(.35, gx - bot->pose.x)) - bot->pose.theta; e = std::atan2(std::sin(e), std::cos(e)); nav.linear.x = gx - bot->pose.x > .05 ? .24 : 0; nav.angular.z = std::fmax(-1.0, std::fmin(1.0, 1.8 * e)); io.publish("cmd_vel_nav", nav);
      if (t >= 3.2 && t < 6.4) { man.linear.x = .22; man.angular.z = t < 4.4 ? .95 : t < 5.5 ? -.5 : 0; io.publish("cmd_vel_teleop", man); }
      std::printf("%s[%.2f,%.4f,%.4f,%.4f,\"%s\",%.3f,%.3f,%.3f,%.3f]", i ? "," : "", t, bot->pose.x, bot->pose.y, bot->pose.theta, mux.active().c_str(), nav.linear.x, nav.angular.z, man.linear.x, man.angular.z); }
    world.step(.01); t += .01; clock->set(t);
  }
  std::printf("]\n");
}
