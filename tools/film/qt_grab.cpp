// Qt 뷰어의 화면을 계속 떠서 저장한다: LD_PRELOAD=qt_grab.so QT_GRAB=<폴더> srf_viz_app ... → <폴더>/<유닉스 ms>.jpg
#include <QAbstractButton>
#include <QApplication>
#include <QDateTime>
#include <QTimer>
#include <QWidget>
static void start() {
  auto* timer = new QTimer(qApp);
  QObject::connect(timer, &QTimer::timeout, [] {
    for (auto* w : QApplication::topLevelWidgets()) if (w->isWindow() && w->isVisible() && w->width() > 400) {
      if (w->width() != 1440) w->resize(1440, 900);
      const auto now = QDateTime::currentMSecsSinceEpoch(); w->grab().save(qEnvironmentVariable("QT_GRAB") + "/" + QString::number(now) + ".jpg", "JPG", 93); return; } });
  timer->start(100);
  // 끌 표시: QT_GRAB_OFF="TF axes,Logs"
  QTimer::singleShot(4000, qApp, [] { const auto off = qEnvironmentVariable("QT_GRAB_OFF").split(','); for (auto* w : QApplication::allWidgets()) if (auto* b = qobject_cast<QAbstractButton*>(w); b && b->isCheckable() && b->isChecked() && off.contains(b->text())) b->click(); });
}
Q_COREAPP_STARTUP_FUNCTION(start)
