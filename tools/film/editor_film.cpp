// 편집기 영상: 진짜 편집기 창 (srf_simulator_editor) 에 마우스 · 키보드 이벤트를 보내고, 창을 장마다 받아 적는다. 커서와 끌려 오는 그림만 여기서 그린다
//   editor_film <w> <h> <배율> > raw.rgb        editor_film <w> <h> <배율> still <장> > one.rgb        h > w 면 3D 화면만 (폰)
//   장면은 FILM_SCENE: 비우면 방 꾸미기 (simulator-editor), tune 이면 기울이기 · 마찰 (simulator-tune, tune_world.yaml 의 절대 경로를 FILM_WORLD 로),
//   touch · paint · text · usd · make (관절 · 움직임) · god · seed (one_of) 는 editor_scenes.hpp
//   물리는 한 장에 1/30 초만큼 직접 돌린다. 만드는 법: README.md
#include <QApplication>
#include <QButtonGroup>
#include <QComboBox>
#include <QLabel>
#include <QListWidget>
#include <QDockWidget>
#include <QDoubleSpinBox>
#include <QMenuBar>
#include <QMimeData>
#include <QMouseEvent>
#include <QPainter>
#include <QPainterPath>
#include <QImage>
#include <QSettings>
#include <QStatusBar>
#include <QTabBar>
#include <QScreen>
#include <QColorDialog>
#include <QMenu>
#include <QPlainTextEdit>
#include <QPushButton>
#include <QTextBlock>
#include <QTimer>
#include <QThread>
#include <QToolBar>
#include <QToolButton>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <filesystem>
#include <functional>
#include <fstream>
#include <map>
#include <memory>
#include <mutex>
#include <optional>
#include <set>
#include <sstream>
#include <string>
#include <thread>
#include <vector>
#include "srf_engine/app.hpp"
#include "srf_engine/node.hpp"
#include "srf_engine/util/i18n.hpp"
#include "srf_simulator/runner.hpp"
#include "srf_simulator/scene/scene_pick.hpp"
#include "srf_simulator/scene/shared_scene.hpp"
#include "srf_simulator/world.hpp"
#define private public  // 창 안의 화면 · 목록을 바로 잡는다
#define protected public
#include "srf_simulator/scene/scene_edit.hpp"
#include "editor/curve.hpp"
#include "editor/drawing.hpp"
#include "editor/inspector.hpp"
#include "editor/library.hpp"
#include "editor/stage.hpp"
#include "editor/timeline.hpp"
#include "editor/windows.hpp"
#include "srf_simulator/usd/usd_export.hpp"
#undef private
#undef protected
using namespace srf_simulator;
using render::Vec3;

namespace {
editor::MainWindow* window;
editor::DocumentWindow* front;  // 지금 찍는 창: window 이거나 물건 창
QWidget* popup = nullptr;       // 창 위에 떠 있는 것 (메뉴 · 색 고르기)
QPointF popup_at;
bool whole = false;             // 폰에서도 창 전체를
editor::Stage* stage;
QWidget* view;
bool tall = false;
int wide, high, only = -1, count = 0;
double physics = 0.0, pace = 1.0;  // pace = 플레이의 배속
QPointF cursor;        // 창 좌표
QImage carried;        // 끌고 있는 파일의 그림
bool pressed = false, hidden = false;
QString caption;       // 화면 아래 큰 글: 문서에 지금 적힌 값

QPointF in_window(QPointF at) { return view->mapTo(front, at); }
QPointF in_view(QPointF at) { return view->mapFrom(front, at); }
QPointF at(const Vec3& p) { const auto out = project_point(stage->scene_.camera(), p); return out ? in_window({out->first, out->second}) : QPointF(); }

void settle(int ms = 25) { for (int i = 0; i < ms / 5; ++i) QApplication::processEvents(), QThread::msleep(5); }

void frame() {
  if (stage->play_) {  // 한 장 = 1/30 초
    for (physics += pace * 100.0 / 30.0; physics >= 1.0; physics -= 1.0) stage->play_->next = 0.0, stage->play_->runner->step_once();
    stage->show_play();
    if (stage->god()->isChecked()) stage->god_->follow();
  }
  QApplication::processEvents();
  ++count;
  if (only >= 0 && count != only) return;
  static const int every = std::max(1, qEnvironmentVariableIntValue("FILM_EVERY"));  // 빨리 훑어보기: N 장에 한 장만
  if (only < 0 && count % every != 0) return;
  const bool small = tall && !whole;
  QWidget* shot = small ? view : static_cast<QWidget*>(front);
  view->setUpdatesEnabled(true);
  QImage out = shot->grab().toImage().convertToFormat(QImage::Format_RGB32);
  view->setUpdatesEnabled(false);
  out.setDevicePixelRatio(1.0);
  if (out.width() != wide || out.height() != high) out = out.scaled(wide, high, Qt::IgnoreAspectRatio, Qt::SmoothTransformation);
  const double s = static_cast<double>(wide) / shot->width();
  QPainter painter(&out);
  painter.setRenderHints(QPainter::Antialiasing | QPainter::SmoothPixmapTransform);
  painter.scale(s, s);
  if (!caption.isEmpty()) {
    const QRectF stand = small ? QRectF(view->rect()) : QRectF(view->mapTo(front, QPoint(0, 0)), QSizeF(view->size()));
    QFont font = painter.font();
    font.setPixelSize(tall ? 34 : 30), font.setWeight(QFont::DemiBold), painter.setFont(font);
    const double w = painter.fontMetrics().horizontalAdvance(caption) + 56.0;
    const QRectF pill(stand.center().x() - w / 2, stand.bottom() - (tall ? 110 : 84), w, 58);
    painter.setPen(Qt::NoPen), painter.setBrush(QColor(0, 0, 0, 190)), painter.drawRoundedRect(pill, 29, 29);
    painter.setPen(QColor(111, 214, 194)), painter.drawText(pill, Qt::AlignCenter, caption);
  }
  if (popup != nullptr) painter.drawPixmap(small ? in_view(popup_at) : popup_at, popup->grab());
  if (!hidden) {
    const QPointF p = small ? in_view(cursor) : cursor;
    if (!carried.isNull()) painter.setOpacity(0.75), painter.drawImage(QRectF(p + QPointF(-48, -36), QSizeF(96, 72)), carried, carried.rect()), painter.setOpacity(1.0);
    painter.translate(p), painter.scale(tall ? 1.1 : 1.5, tall ? 1.1 : 1.5);
    if (pressed) painter.setPen(Qt::NoPen), painter.setBrush(QColor(111, 214, 194, 90)), painter.drawEllipse(QPointF(0, 0), 11, 11);
    QPainterPath arrow;
    arrow.addPolygon(QPolygonF({{0, 0}, {0, 16.5}, {3.9, 12.9}, {6.5, 18.7}, {9.1, 17.5}, {6.5, 11.9}, {11.7, 11.9}})), arrow.closeSubpath();
    painter.setPen(QPen(Qt::white, 1.4)), painter.setBrush(Qt::black), painter.drawPath(arrow);
  }
  painter.end();
  out = out.convertToFormat(QImage::Format_RGB888);
  for (int y = 0; y < high; ++y) std::fwrite(out.constScanLine(y), 1, static_cast<std::size_t>(wide) * 3, stdout);
  if (only >= 0) std::exit(0);
}
void hold(int n) { while (n-- > 0) frame(); }
double ease(double t) { return t * t * (3.0 - 2.0 * t); }

// 커서를 to 까지 n 장에. 가는 동안 장마다 each
void glide(QPointF to, int n, const std::function<void()>& each = {}) {
  const QPointF from = cursor, side = QPointF(-(to - from).y(), (to - from).x()) * 0.06;  // 살짝 휜 길
  for (int i = 1; i <= n; ++i) {
    const double u = ease(static_cast<double>(i) / n);
    cursor = from + (to - from) * u + side * std::sin(3.14159 * u);
    if (each) each();
    frame();
  }
}
void mouse(QEvent::Type type, Qt::MouseButton button, Qt::MouseButtons held) {
  const QPointF p = in_view(cursor);
  QMouseEvent event(type, p, view->mapToGlobal(p), button, held, Qt::NoModifier);
  QApplication::sendEvent(view, &event);
}
void pull(QPointF to, int n, Qt::MouseButton button = Qt::LeftButton) {  // 눌러서 끌고 놓는다
  pressed = true, mouse(QEvent::MouseButtonPress, button, button);
  glide(to, n, [&] { mouse(QEvent::MouseMove, Qt::NoButton, button); });
  mouse(QEvent::MouseButtonRelease, button, Qt::NoButton), pressed = false;
  settle();
}
void click(int n = 3) { pressed = true, mouse(QEvent::MouseButtonPress, Qt::LeftButton, Qt::LeftButton), hold(n), mouse(QEvent::MouseButtonRelease, Qt::LeftButton, Qt::NoButton), pressed = false, settle(); }
void zoom(double by, int n) {
  for (int i = 0; i < n; ++i) {
    const QPointF p = in_view(cursor);
    QWheelEvent wheel(p, view->mapToGlobal(p), {}, {0, static_cast<int>(std::lround(std::log(by) / n / std::log(0.999)))}, Qt::NoButton, Qt::NoModifier, Qt::NoScrollPhase, false);
    QApplication::sendEvent(view, &wheel), frame();
  }
}
void group(int row) { window->library_->names_->setCurrentRow(row), settle(60), window->library_->pool_.waitForDone(), settle(60); }  // 그림이 다 나올 때까지

// 커서에 든 것을 3D 화면의 그 자리로 끌어다 놓는다
void carry_in(QMimeData& mime, QPointF to, int n, const std::string& name) {
  pressed = true, hold(2);
  bool inside = false;
  glide(to, n, [&] {
    const QPointF p = in_view(cursor);
    if (!view->rect().contains(p.toPoint())) return;
    if (!inside) {
      QDragEnterEvent enter(p.toPoint(), Qt::CopyAction, &mime, Qt::LeftButton, Qt::NoModifier);
      QApplication::sendEvent(view, &enter), inside = true;
      if (!stage->coming_.empty()) carried = {};  // 놓일 모습이 보이면 그림은 뺀다
    }
    QDragMoveEvent move(p.toPoint(), Qt::CopyAction, &mime, Qt::LeftButton, Qt::NoModifier);
    QApplication::sendEvent(view, &move);
  });
  if (!view->rect().contains(in_view(cursor).toPoint())) std::fprintf(stderr, "%s: outside the view\n", name.c_str()), std::exit(1);  // 안 놓인 채로 찍지 않게
  QDropEvent drop(in_view(cursor), Qt::CopyAction, &mime, Qt::LeftButton, Qt::NoModifier);
  QApplication::sendEvent(view, &drop);
  pressed = false, carried = {}, settle(40);
}

// 목록에서 name 을 집어 그 자리에 놓는다
void bring(const std::string& name, const Vec3& to, int go, int carry) {
  auto* list = window->library_->items_;
  QListWidgetItem* item = nullptr;
  for (int i = 0; i < list->count(); ++i) if (std::filesystem::path(list->item(i)->data(Qt::UserRole).toString().toStdString()).stem() == name) item = list->item(i);
  if (item == nullptr) std::fprintf(stderr, "no %s\n", name.c_str()), std::exit(1);
  if (!tall) {
    list->scrollToItem(item, QAbstractItemView::PositionAtCenter), settle(30);
    glide(QPointF(list->viewport()->mapTo(window, list->visualItemRect(item).center())), go);
    list->setCurrentItem(item);
  } else cursor = in_window({view->width() * 0.5, view->height() + 30.0});
  for (int i = 0; i < 200 && item->icon().isNull(); ++i) settle(20);
  carried = item->icon().pixmap(160, 120).toImage();
  QMimeData mime;
  mime.setData(editor::kFileMime, item->data(Qt::UserRole).toString().toUtf8());
  carry_in(mime, at(to), carry, name);
}
void key(QEvent::Type type, int code) { QKeyEvent event(type, code, Qt::NoModifier); QApplication::sendEvent(view, &event); }
editor::Keys thing(const char* name) { return {"objects", name}; }
double number(const char* name, const char* field) { return editor::Documents::at(window->documents_.effective(window->path_), thing(name))[field].as_double(); }

// 고리를 끌어 돌린다: degrees 만큼 (문서에 적히는 부호와 같다)
void turn(SceneEditor::Handle which, double degrees, int n) {
  const auto handles = stage->scene_.edits.handles();
  if (!handles) std::fprintf(stderr, "no handles\n"), std::exit(1);
  const auto ring = SceneEditor::handle_line(stage->scene_.camera(), *handles, which);
  const double cells = degrees / (180.0 / 32.0), middle = (static_cast<double>(ring.size()) - 1.0) / 2.0;
  const auto on = [&](double i) { const auto k = static_cast<std::size_t>(std::clamp(i, 0.0, ring.size() - 1.001)); return in_window(ring[k] + (ring[k + 1] - ring[k]) * (i - static_cast<double>(k))); };
  glide(on(middle - cells / 2), 14), hold(3);
  pressed = true, mouse(QEvent::MouseButtonPress, Qt::LeftButton, Qt::LeftButton);
  for (int i = 1; i <= n; ++i) cursor = on(middle - cells / 2 + cells * ease(static_cast<double>(i) / n)), mouse(QEvent::MouseMove, Qt::NoButton, Qt::LeftButton), frame();
  mouse(QEvent::MouseButtonRelease, Qt::LeftButton, Qt::NoButton), pressed = false, settle(60);
}

// 속성 창의 숫자 칸에 쳐 넣는다
void type(const char* field, const QString& text) {
  auto* panel = front->inspector_;
  QLabel* name = nullptr;
  for (const auto& row : panel->rows_) if (row.at.back() == field) name = row.name;
  if (name == nullptr) std::fprintf(stderr, "no field %s\n", field), std::exit(1);
  panel->ensureWidgetVisible(name, 0, 120), settle(40);
  const auto level = [&](QWidget* w) { return w->mapTo(front, w->rect().center()).y(); };
  QDoubleSpinBox* box = nullptr;
  for (auto* one : panel->findChildren<QDoubleSpinBox*>()) if (one->isVisibleTo(panel) && (box == nullptr || std::abs(level(one) - level(name)) < std::abs(level(box) - level(name)))) box = one;
  if (!tall) glide(QPointF(box->mapTo(front, box->rect().center())), 16), pressed = true, hold(3), pressed = false;
  box->setFocus(), box->selectAll(), hold(5);
  for (const QChar c : text) {
    QKeyEvent down(QEvent::KeyPress, 0, Qt::NoModifier, QString(c));
    QApplication::sendEvent(box, &down), hold(4);
  }
  QKeyEvent enter(QEvent::KeyPress, Qt::Key_Return, Qt::NoModifier);
  QApplication::sendEvent(box, &enter), settle(60);
}

void play(bool on) {
  auto* button = window->bar_->findChild<QToolButton*>("play");
  if (!tall) glide(QPointF(button->mapTo(window, button->rect().center())), 12), pressed = true, hold(3), pressed = false;
  button->click(), physics = 0.0;
  if (on) stage->play_->runner->stop();  // 물리 스레드를 세우고 장마다 직접 돌린다
  settle(60);
}

void tune() {
  const auto say = [] { caption = QString("friction %1").arg(number("crate", "friction")); };
  hold(10);
  glide(at({-0.1, 0.45, 0.39}), 12), click(), hold(3);
  const auto arrow_up = [](Vec3 foot, double by, int n) {  // 파란 화살표를 끌어 위아래로
    const auto line = SceneEditor::handle_line(stage->scene_.camera(), *stage->scene_.edits.handles(), SceneEditor::Handle::Z);
    glide(in_window(line.back()), 10), hold(2);
    const auto base = project_point(stage->scene_.camera(), foot), top = project_point(stage->scene_.camera(), {foot.x, foot.y, foot.z + by});
    pull(cursor + QPointF(top->first - base->first, top->second - base->second), n), hold(3);
  };
  turn(SceneEditor::Handle::Roll, -15.0, 34), hold(4);
  arrow_up({0, 0, 0.35}, -0.15, 14), hold(4);
  // 상자: 화살표로 들어 올리고, 같은 각도로 기울이고, 널빤지 위로 끈다
  glide(at({-0.85, -0.35, 0.3}), 14), click(), hold(3);
  arrow_up({-0.85, -0.35, 0.0}, 0.36, 18);
  turn(SceneEditor::Handle::Roll, -15.0, 24), hold(3);
  const QPointF from = at({-0.85, -0.42, 0.74}), to = at({0.0, -0.42, 0.74});
  glide(from, 10), pull(to, 26), hold(8);
  say();
  play(true), hold(75);                       // 안 미끄러진다
  play(false), hold(6);
  window->choose(thing("crate")), settle(60);
  type("friction", "0.05"), say(), hold(14);
  play(true), hold(110);                      // 미끄러져 상자 더미를 무너뜨린다
  play(false), hold(10);
}
#include "editor_scenes.hpp"
}  // namespace

int main(int argc, char** argv) {
  wide = std::atoi(argv[1]), high = std::atoi(argv[2]);
  const double scale = std::atof(argv[3]);
  if (argc > 5) only = std::atoi(argv[5]);
  tall = high > wide;
  qputenv("QT_SCALE_FACTOR", argv[3]);
  if (!qEnvironmentVariableIsSet("QT_QPA_PLATFORM")) qputenv("QT_QPA_PLATFORM", "offscreen");
  if (!qEnvironmentVariableIsSet("SRF_SIM_VIEW")) qputenv("SRF_SIM_VIEW", "cpu");
  QApplication qt(argc, argv);
  QApplication::setOrganizationName("srf-film"), QApplication::setApplicationName("editor_film");  // 사용자의 편집기 설정을 건드리지 않는다
  QSettings().clear();
  editor::dress(qt);
  srf_engine::i18n::set_language("en");
  srf_engine::App app;
  srf_engine::Node node(app.context(), "editor_film");
  editor::Documents documents(with_simulator_package({}));
  editor::MainWindow main_window(documents, node);
  window = &main_window, front = window, stage = window->stage_, view = stage->findChild<QWidget*>();
  if (tall) {
    for (auto* dock : window->findChildren<QDockWidget*>()) dock->hide();
    window->bar_->hide(), window->menuBar()->hide(), window->statusBar()->hide();
  }
  window->resize(static_cast<int>(std::lround(wide / scale)), static_cast<int>(std::lround(high / scale)));
  window->show();
  if (!tall) for (auto* dock : window->findChildren<QDockWidget*>()) if (dock->isAncestorOf(window->library_)) window->resizeDocks({dock}, {205}, Qt::Vertical);
  for (auto* action : window->bar_->actions()) if (action->isCheckable() && action->text() == "Floor grid") action->setChecked(true);
  settle(400);
  group(1), group(0);
  cursor = QPointF(window->width() * 0.52, window->height() * 0.36);
  Vec3 look{0.15, tall ? 0.25 : 0.3, 0.12};
  double far = tall ? 5.0 : 4.5;
  const auto aim = [&](Vec3 to, double distance) { std::lock_guard<std::mutex> lock(stage->scene_.mutex); stage->scene_.look = SharedScene::Look{to, distance}; };
  const auto fly = [&](Vec3 to, double distance, int n) {
    for (int i = 1; i <= n; ++i) { const double u = ease(static_cast<double>(i) / n); aim({look.x + (to.x - look.x) * u, look.y + (to.y - look.y) * u, look.z + (to.z - look.z) * u}, far + (distance - far) * u), view->update(), frame(); }
    look = to, far = distance;
  };
  aim(look, far), view->grab(), settle(100);  // 보는 자리는 그릴 때 정해진다
  view->setUpdatesEnabled(false);           // 찍을 때만 그린다

  if (qEnvironmentVariable("FILM_SCENE") == "tune") {
    window->open_world(qEnvironmentVariable("FILM_WORLD").toStdString()), settle(300);
    stage->set_snap(true);
    for (auto* dock : window->findChildren<QDockWidget*>()) if (dock->isAncestorOf(window->library_)) dock->hide();
    look = {-0.1, 0.4, tall ? 0.1 : 0.16}, far = tall ? 2.35 : 2.8, aim(look, far), view->setUpdatesEnabled(true), view->grab(), settle(100), view->setUpdatesEnabled(false);
    tune();
    std::fprintf(stderr, "frames %d\n", count);
    return 0;
  }
  if (const auto scene = qEnvironmentVariable("FILM_SCENE"); !scene.isEmpty()) {
    window->statusBar()->hide();  // 저장한 자리 (경로) 가 뜬다
    const std::map<QString, std::function<void(const Aim&)>> scenes{{"touch", touch}, {"paint", paint}, {"text", text}, {"usd", usd}, {"make", make}, {"god", god}, {"seed", seed}};
    scenes.at(scene)([&](Vec3 to, double distance, int n) {
      if (n > 0) return fly(to, distance, n);
      look = to, far = distance, aim(look, far), view->setUpdatesEnabled(true), view->grab(), settle(100), view->setUpdatesEnabled(false);
    });
    std::fprintf(stderr, "frames %d\n", count);
    std::fflush(stdout), std::_Exit(0);
  }
  hold(8);
  bring("desk", {0.9, 0.55, 0}, 14, 18), hold(4);
  bring("office_chair", {0.75, -0.3, 0}, 10, 13), hold(2);
  bring("laptop", {0.75, 0.5, 0.74}, 8, 12), hold(1);
  bring("desk_lamp", {1.45, 0.85, 0.74}, 7, 10);
  bring("bookshelf", {1.1, 2.0, 0}, 7, 10);
  bring("potted_plant", {-0.2, 1.75, 0}, 7, 10), hold(3);
  for (int row = 0; row < 3; ++row)
    for (int level = 0; level < 3; ++level) bring("cardboard_box", {-0.5, -0.3 + 0.24 * row, 0.205 * level}, row + level == 0 ? 8 : 3, row + level == 0 ? 10 : 5);
  bring("coca_cola_can", {-0.5, 1.0, 0}, 6, 9);
  if (!tall) {
    auto* names = window->library_->names_;
    glide(QPointF(names->viewport()->mapTo(window, names->visualItemRect(names->item(1)).center())), 8), pressed = true, hold(2), pressed = false;
  }
  group(1);
  bring("turtlebot3_waffle_pi", {-0.5, -0.85, 0}, 7, 12), hold(5);
  // 바닥의 고리를 끌어 로봇이 상자를 보게 돌린다
  const auto handles = stage->scene_.edits.handles();
  if (!handles) std::fprintf(stderr, "no handles\n"), std::exit(1);
  const auto ring = SceneEditor::handle_line(stage->scene_.camera(), *handles, SceneEditor::Handle::Yaw);
  const std::size_t from = ring.size() / 2 - 8, to = from + 16;  // 32 칸 = 180°
  glide(in_window(ring[from]), 10), hold(2);
  pressed = true, mouse(QEvent::MouseButtonPress, Qt::LeftButton, Qt::LeftButton);
  for (int i = 1; i <= 16; ++i) cursor = in_window(ring[from + (to - from) * static_cast<std::size_t>(i) / 16]), mouse(QEvent::MouseMove, Qt::NoButton, Qt::LeftButton), frame();
  mouse(QEvent::MouseButtonRelease, Qt::LeftButton, Qt::NoButton), pressed = false, settle(60), hold(4);
  // 빈 바닥을 눌러 고른 것을 놓고, 플레이: W 로 몬다
  glide(at({-1.1, -0.2, 0}), 9), click();
  auto* play = window->bar_->findChild<QToolButton*>("play");
  if (!tall) glide(QPointF(play->mapTo(window, play->rect().center())), 12), pressed = true, hold(3), pressed = false;
  play->click(), stage->play_->runner->stop();  // 물리 스레드를 세우고 장마다 직접 돌린다 (둘이 같이 돌리면 죽는다)
  hidden = tall;
  hold(4);
  key(QEvent::KeyPress, Qt::Key_W);
  fly({-0.4, 0.05, 0.08}, tall ? 3.2 : 2.5, 34);
  hold(62);
  key(QEvent::KeyRelease, Qt::Key_W);
  hold(26);
  std::fprintf(stderr, "frames %d\n", count);
}
