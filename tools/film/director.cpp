// 시뮬레이터 창의 촬영 감독: DYLD_INSERT_LIBRARIES=director.dylib FILM_CAM="초:yaw:pitch:거리[:x:y:z];…" FILM_DIR=<폴더> <앱>_simulator …
//   화면 (GpuSceneView) 만 FILM_SIZE (1920x960) 로 떠서 <폴더>/<번호>.jpg 로 쓴다 (초당 30). x y z 가 없으면 로봇을 따라간다. 시각은 켜고 FILM_WAIT 초 뒤부터
//   <폴더>/cam 파일을 쓰면 (같은 글) 그때부터 그 카메라로, <폴더>/stop 이 생기면 창을 닫는다. 배경은 FILM_BACK="r,g,b"
#include <QApplication>
#include <QDir>
#include <QDockWidget>
#include <QFile>
#include <QThreadPool>
#include <QTimer>
#include <QElapsedTimer>
#include <QScreen>
#include <QWindow>
#include <typeinfo>
#include <sstream>
#include <memory>
#include <mutex>
#include <chrono>
#include <unordered_map>
#include <vector>
#include <optional>
#include <functional>
#include <map>
#include <set>
#include <deque>
#include <atomic>
#include <thread>
#include <condition_variable>
#include <QOpenGLWidget>
#include <QOpenGLFunctions>
#include <QOpenGLShaderProgram>
#include <QSet>
#define private public
#include "srf_simulator/scene/gpu_scene_view.hpp"
#undef private
#include "srf_simulator/scene/shared_scene.hpp"
namespace {
struct Key { double t, yaw, pitch, far; bool free = false; double x = 0, y = 0, z = 0; };
std::vector<Key> read(const QString& text) {
  std::vector<Key> keys;
  for (const auto& part : text.trimmed().split(';', Qt::SkipEmptyParts)) {
    const auto v = part.split(':'); if (v.size() < 4) continue;
    Key k{v[0].toDouble(), v[1].toDouble(), v[2].toDouble(), v[3].toDouble()};
    if (v.size() >= 7) k.free = true, k.x = v[4].toDouble(), k.y = v[5].toDouble(), k.z = v[6].toDouble();
    keys.push_back(k);
  }
  return keys;
}
double ease(double a) { return a * a * (3 - 2 * a); }
struct Director {
  srf_simulator::GpuSceneView* view = nullptr; QTimer timer; QElapsedTimer clock, cut; std::vector<Key> keys; int n = 0; bool rolling = false; double sx = 0, sy = 0; bool first = true;
  const QString dir = qEnvironmentVariable("FILM_DIR");
  void find() {
    for (auto* w : QApplication::allWidgets()) if (QString(typeid(*w).name()).contains("GpuSceneView") && w->isVisible()) view = static_cast<srf_simulator::GpuSceneView*>(w);
    if (!view) return;
    for (auto* w : QApplication::allWidgets()) if (auto* d = qobject_cast<QDockWidget*>(w)) d->hide();
    const auto size = qEnvironmentVariable("FILM_SIZE", "1920x960").split('x'); const double r = view->devicePixelRatioF();
    view->setFixedSize(qRound(size[0].toInt() / r), qRound(size[1].toInt() / r)); view->window()->adjustSize(); view->window()->lower();
    keys = read(qEnvironmentVariable("FILM_CAM", "0:0.35:0.5:2.6")); clock.start(); cut.start();
  }
  void tick() {
    if (!view) return find();
    if (QFile::exists(dir + "/stop")) { view->window()->close(); return QApplication::quit(); }
    if (QFile f(dir + "/cam"); f.open(QIODevice::ReadOnly)) { const auto k = read(QString::fromUtf8(f.readAll())); f.close(); f.remove(); if (!k.empty()) keys = k, cut.restart(), first = true; }
    if (!rolling && clock.elapsed() > qEnvironmentVariable("FILM_WAIT", "3").toDouble() * 1000) rolling = true, cut.restart(), first = true;
    const double t = cut.elapsed() / 1000.0; const Key *a = &keys.front(), *b = a; for (const auto& k : keys) { if (k.t <= t) a = b = &k; else { b = &k; break; } }
    const double m = b == a || b->t <= a->t ? 0 : ease((t - a->t) / (b->t - a->t)); const auto mix = [&](double p, double q) { return p + (q - p) * m; };
    view->yaw_ = mix(a->yaw, b->yaw), view->pitch_ = mix(a->pitch, b->pitch), view->distance_ = mix(a->far, b->far);
    view->follow_ = false;
    if (a->free) view->target_ = {mix(a->x, b->x), mix(a->y, b->y), mix(a->z, b->z)};
    else if (const auto s = view->snapshots_.latest()) { // 걸음마다의 흔들림은 빼고 부드럽게 따라간다
      const auto* f = srf_simulator::followed_robot(view->scene_, *s); const double x = f ? f->pose.x : s->robot_pose.x, y = f ? f->pose.y : s->robot_pose.y;
      if (first) sx = x, sy = y, first = false; sx += (x - sx) * 0.08, sy += (y - sy) * 0.08; view->target_ = {sx, sy, qEnvironmentVariable("FILM_Z", "0.12").toDouble()}; }
    { const std::lock_guard<std::mutex> lock(view->scene_.mutex); view->scene_.labels.clear();
      if (const auto c = qEnvironmentVariable("FILM_BACK").split(','); c.size() == 3) for (int i = 0; i < 3; ++i) view->scene_.lighting.background[i] = c[i].toFloat(); }
    view->show_scan_ = qEnvironmentVariableIsSet("FILM_SCAN");
    const QImage image = view->grabFramebuffer(); if (!rolling) return;
    const QString name = dir + "/" + QString("%1").arg(clock.elapsed(), 8, 10, QChar('0')) + ".jpg"; QThreadPool::globalInstance()->start([image, name] { image.save(name, "JPG", 94); });
  }
};
void start() {
  if (!qEnvironmentVariableIsSet("FILM_DIR") || !qobject_cast<QApplication*>(QCoreApplication::instance())) return;
  auto* d = new Director; QObject::connect(&d->timer, &QTimer::timeout, [d] { d->tick(); }); d->timer.setTimerType(Qt::PreciseTimer); d->timer.start(33);
}
}  // namespace
Q_COREAPP_STARTUP_FUNCTION(start)
// 찍는 동안 부저가 사람의 스피커로 울리지 않게 한다
extern "C" void sink_volume(void*, double) __asm("__ZN10QAudioSink9setVolumeEd");
extern "C" void quiet(void* sink, double) { sink_volume(sink, 0.0); }
__attribute__((used, section("__DATA,__interpose"))) static struct { const void *now, *was; } mute{reinterpret_cast<const void*>(&quiet), reinterpret_cast<const void*>(&sink_volume)};
