// 편집기의 할 일마다 짧은 장면 하나 (editor_film.cpp 가 안에 넣는다). FILM_ART = 새 파일을 둘 빈 폴더, FILM_PICTURE = 입힐 그림
using Aim = std::function<void(Vec3 to, double distance, int frames)>;  // frames 0 = 바로
using Handle = SceneEditor::Handle;

std::string art(const std::string& name) { return (std::filesystem::path(qEnvironmentVariable("FILM_ART").toStdString()) / name).string(); }
void files(bool on) { for (auto* dock : window->findChildren<QDockWidget*>()) if (dock->isAncestorOf(window->library_)) dock->setVisible(on && !tall); }
void begin(const std::string& name, const std::string& yaml, const Aim& aim, Vec3 look, double far) {
  window->open_world(window->documents_.create(art(name), yaml)), settle(300);
  aim(look, far, 0);
  cursor = in_window({view->width() * 0.55, view->height() * 0.6});
}
constexpr const char* kFloor = "  floor: {extends: package://srf_simulator/objects/floor.yaml, size: [24, 24, 0.003], texture: package://srf_simulator/textures/concrete_3.jpg, texture_size: 3.0, color: [0.36, 0.37, 0.38], gloss: 0.15}\n";
// 목록의 묶음을 이름으로
void shelf(const QString& name) {
  auto* names = window->library_->names_;
  for (int row = 0; row < names->count(); ++row) {
    if (!names->item(row)->text().startsWith(name)) continue;
    if (!tall) glide(QPointF(names->viewport()->mapTo(front, names->visualItemRect(names->item(row)).center())), 9), pressed = true, hold(2), pressed = false;
    return group(row);
  }
  std::fprintf(stderr, "no group %s\n", qPrintable(name)), std::exit(1);
}
// 화살표 하나를 끌어 그 축으로 by 만큼
void along(Handle axis, double by, int n) {
  const auto handles = stage->scene_.edits.handles();
  if (!handles) std::fprintf(stderr, "no handles\n"), std::exit(1);
  const Vec3 foot = handles->at, goal{foot.x + (axis == Handle::X ? by : 0), foot.y + (axis == Handle::Y ? by : 0), foot.z + (axis == Handle::Z ? by : 0)};
  glide(in_window(SceneEditor::handle_line(stage->scene_.camera(), *handles, axis).back()), 8), hold(1);
  pull(cursor + at(goal) - at(foot), n);
}
// 흰 네모를 끌어 k 배로
void grow(double k, int n) {
  const auto line = SceneEditor::handle_line(stage->scene_.camera(), *stage->scene_.edits.handles(), Handle::Size);
  glide(in_window(line[1]), 9), hold(2);
  pull(in_window(line[0] + (line[1] - line[0]) * k), n);
}
void pick(Vec3 on) { glide(at(on), 11), click(), hold(2); }

// 옮기고, 돌리고, 키운다
void touch(const Aim& aim) {
  files(false);
  const std::string o = "package://srf_simulator/objects/";
  begin("my_room.yaml", "objects:\n  rug: {extends: " + o + "rug.yaml, pose: {x: 0.3, y: 0.1}}\n  desk: {extends: " + o + "desk.yaml, pose: {x: 0.5, y: 0.5}}\n  laptop: {extends: " + o + "laptop.yaml, pose: {x: 0.35, y: 0.45, z: 0.74}}\n  chair: {extends: " + o + "office_chair.yaml, pose: {x: -0.9, y: -0.6, yaw: 1.2}}\n  plant: {extends: " + o + "potted_plant.yaml, pose: {x: -0.75, y: 0.75}}\n", aim, {0.05, 0.3, tall ? 0.7 : 0.62}, tall ? 5.2 : 4.0);
  hold(8);
  pick({-0.9, -0.6, 0.45});
  along(Handle::X, 1.25, 24), hold(3);
  turn(Handle::Yaw, 60, 20), hold(4);
  window->choose(thing("plant")), settle(60), hold(2);
  grow(2.2, 34), hold(6), window->choose({}), settle(60);
  aim({0.1, 0.3, 0.85}, tall ? 7.0 : 5.2, 22), hold(16);
}

editor::ObjectWindow* open_object(const std::string& path) {
  auto* object = window->open_object(path);
  if (tall) {
    for (auto* dock : object->findChildren<QDockWidget*>()) dock->hide();
    object->bar_->hide(), object->menuBar()->hide();
  }
  object->statusBar()->hide(), object->resize(window->size());
  front = object, stage = object->stage_, view = stage->findChild<QWidget*>();
  settle(300);
  return object;
}
void back() { front->hide(), front = window, stage = window->stage_, view = stage->findChild<QWidget*>(), view->setUpdatesEnabled(false); }

// 단추의 메뉴를 열어 하나를 누른다
void from_menu(QToolButton* button, QAction* action) {
  if (!tall) {
    auto* menu = button->menu();
    glide(QPointF(button->mapTo(front, button->rect().center())), 7), pressed = true, hold(2), pressed = false;
    menu->ensurePolished(), menu->resize(menu->sizeHint());
    popup = menu, popup_at = button->mapTo(front, button->rect().bottomLeft()) + QPointF(0, 4);
    popup_at.setY(std::min<double>(popup_at.y(), front->height() - menu->height() - 8.0));
    glide(popup_at + QPointF(menu->actionGeometry(action).center()), 6), menu->setActiveAction(action), hold(3);
    popup = nullptr;
  }
  action->trigger(), settle(60), hold(3);
}
void add_part(int which) {
  for (auto* one : front->bar_->findChildren<QToolButton*>()) if (one->text().startsWith("+ ")) return from_menu(one, one->menu()->actions().at(which));
}
void add_field(const QString& name) {
  auto* panel = front->inspector_;
  panel->fill_add_menu();
  for (auto* one : panel->add_->menu()->actions()) if (one->text() == name) return from_menu(panel->add_, one);
  std::fprintf(stderr, "no field %s\n", qPrintable(name)), std::exit(1);
}
// 색 칸을 눌러 고른다
void dye(const QColor& to) {
  auto* panel = front->inspector_;
  QLabel* name = nullptr;
  const auto find = [&] { for (const auto& row : panel->rows_) if (row.at.back() == "color") name = row.name; };
  find();
  if (name == nullptr) add_field("Color"), settle(60), find();
  if (name == nullptr) std::fprintf(stderr, "no color\n"), std::exit(1);
  panel->ensureWidgetVisible(name, 0, 120), settle(40);
  const auto level = [&](QWidget* w) { return w->mapTo(front, w->rect().center()).y(); };
  QPushButton* button = nullptr;
  for (auto* one : panel->findChildren<QPushButton*>()) if (one->isVisibleTo(panel) && one->text().isEmpty() && std::abs(level(one) - level(name)) < 14) button = one;
  if (!tall) glide(QPointF(button->mapTo(front, button->rect().center())), 10), pressed = true, hold(2), pressed = false;
  QTimer::singleShot(0, [&] {
    auto* dialog = qobject_cast<QColorDialog*>(QApplication::activeModalWidget());
    const QColor from = dialog->currentColor();
    QWidget* field = nullptr;
    for (auto* one : dialog->findChildren<QWidget*>()) if (QString(one->metaObject()->className()).endsWith("QColorPicker")) field = one;
    settle(60);
    if (!tall) popup = dialog, popup_at = QPointF(front->width() - dialog->width() - 24, 90);
    const auto spot = [&](const QColor& c) { return popup_at + QPointF(field->mapTo(dialog, QPoint(0, 0))) + QPointF((1.0 - std::max(0.0F, c.hueF())) * field->width(), (1.0 - c.saturationF()) * field->height()); };
    if (!tall && field != nullptr) glide(spot(from), 7), pressed = true;
    const int n = 14;
    for (int i = 1; i <= n; ++i) {
      const double u = ease(static_cast<double>(i) / n);
      const auto mix = [&](double a, double b) { return static_cast<float>(a + (b - a) * u); };
      const QColor now = QColor::fromHsvF(mix(std::max(0.0F, from.hueF()), std::max(0.0F, to.hueF())), mix(from.saturationF(), to.saturationF()), mix(from.valueF(), to.valueF()));
      if (!tall && field != nullptr) cursor = spot(now);
      dialog->setCurrentColor(now), settle(20), frame();
    }
    pressed = false, hold(3), popup = nullptr, dialog->accept();
  });
  button->click(), settle(60);
}

// 밖에서 들고 온 파일의 그림
QImage file_icon(const QString& name, const QImage& inside) {
  QImage out(320, 240, QImage::Format_ARGB32_Premultiplied);
  out.fill(Qt::transparent);
  QPainter p(&out);
  p.setRenderHint(QPainter::SmoothPixmapTransform), p.setRenderHint(QPainter::Antialiasing);
  if (inside.isNull()) p.setPen(Qt::NoPen), p.setBrush(QColor(238, 240, 244)), p.drawRoundedRect(QRectF(100, 10, 120, 160), 12, 12);
  else p.drawImage(QRectF(80, 10, 160, 160), inside);
  QFont font = p.font();
  font.setPixelSize(30), font.setWeight(QFont::DemiBold), p.setFont(font), p.setPen(Qt::white);
  p.drawText(QRectF(0, 178, 320, 50), Qt::AlignCenter, name);
  return out;
}

// 내 그림 (라인 표지) 을 목록에 넣고, 판에 붙이고, 탱크는 재질을 바꿔 본다
void paint(const Aim& aim) {
  files(true);
  const QString picture = qEnvironmentVariable("FILM_PICTURE");
  const std::string steel = "color: [0.30, 0.34, 0.38], texture: package://srf_simulator/textures/metal_2.jpg, texture_size: 0.8, gloss: 0.5";
  begin("station.yaml", std::string("lighting: {key: 0.8, fill: 0.4}\nobjects:\n") + kFloor +
    "  sign: {body_type: static, shape: box, size: [0.03, 0.8, 0.8], color: [0.9, 0.9, 0.9], texture_size: 0.8, pose: {x: 0.6, y: 0.65, z: 0.35, yaw: 3.1416}}\n"
    "  posts: {body_type: static, parts: {left: {shape: box, size: [0.05, 0.05, 1.15], " + steel + ", pose: {x: 0.64, y: 0.95}}, right: {shape: box, size: [0.05, 0.05, 1.15], " + steel + ", pose: {x: 0.64, y: 0.35}}}}\n"
    "  tank: {body_type: static, shape: cylinder, radius: 0.36, height: 0.95, color: [0.9, 0.9, 0.9], texture_size: 0.8, roughness: 0.8, metallic: 0.0, pose: {x: 0.3, y: -0.6}}\n"
    "  plinth: {body_type: static, shape: cylinder, radius: 0.42, height: 0.06, " + steel + ", pose: {x: 0.3, y: -0.6}}\n", aim, {0.4, 0.05, 0.5}, tall ? 2.9 : 3.2);
  shelf("Textures"), hold(4);
  auto* library = window->library_;
  if (!tall) {
    cursor = QPointF(window->width() + 40.0, window->height() * 0.45), carried = file_icon("line-3.png", QImage(picture)), pressed = true;
    glide(QPointF(library->items_->mapTo(front, library->items_->rect().center())), 20);
  }
  QMimeData mime;
  mime.setUrls({QUrl::fromLocalFile(picture)});
  QDragEnterEvent enter({300, 60}, Qt::CopyAction, &mime, Qt::LeftButton, Qt::NoModifier);
  QApplication::sendEvent(library, &enter);
  QDropEvent drop({300, 60}, Qt::CopyAction, &mime, Qt::LeftButton, Qt::NoModifier);
  QApplication::sendEvent(library, &drop), pressed = false, carried = {}, settle(200), library->pool_.waitForDone(), settle(60), hold(6);
  bring(std::filesystem::path(picture.toStdString()).stem().string(), {0.585, 0.65, 0.75}, 8, 16), hold(2), window->choose({}), settle(60), hold(10);
  shelf("Textures");
  for (const char* one : {"concrete_1", "rubber", "plastic_1", "brushed_metal"}) bring(one, {-0.05, -0.55, 0.6}, 8, 11), window->choose({}), settle(60), hold(7);
  window->choose(thing("tank")), settle(60);
  type("metallic", "1"), hold(6);
  type("roughness", "0.25"), window->choose({}), settle(60), hold(24);
}

// 3D 로 만지면 글이 바뀌고, 글을 고치면 3D 가 바뀐다
void text(const Aim& aim) {
  files(false);
  for (auto* dock : window->findChildren<QDockWidget*>()) {
    if (!dock->isAncestorOf(window->text_)) { dock->hide(); continue; }
    if (tall) whole = true, window->addDockWidget(Qt::BottomDockWidgetArea, dock), dock->show(), window->resizeDocks({dock}, {300}, Qt::Vertical);
    else window->resizeDocks({dock}, {470}, Qt::Horizontal);
    dock->findChild<QTabWidget*>()->setCurrentIndex(1);
  }
  auto* pad = window->text_;
  QFont font("Menlo");
  font.setPixelSize(15), pad->setFont(font), pad->setStyleSheet("font-family: Menlo; font-size: 15px;");
  begin("my_world.yaml", "objects:\n  crate:\n    extends: package://srf_simulator/objects/crate.yaml\n    pose: {x: -0.6, y: -0.3}\n  post:\n    body_type: static\n    shape: cylinder\n    radius: 0.06\n    height: 0.8\n    color: [0.96, 0.62, 0.2]\n    pose: {x: 0.5, y: -0.1}\n", aim, {0.1, 0.15, 0.3}, tall ? 3.4 : 2.9);
  // 고른 줄을 밝힌다: 무엇이 바뀌는지
  const auto mark = [&](const QString& word) {
    QTextEdit::ExtraSelection line;
    line.cursor = QTextCursor(pad->document()->find(word));
    if (line.cursor.isNull()) std::fprintf(stderr, "no %s in\n%s\n", qPrintable(word), qPrintable(pad->toPlainText())), std::exit(1);
    line.format.setBackground(QColor(40, 90, 82)), line.format.setProperty(QTextFormat::FullWidthSelection, true), line.cursor.clearSelection();
    pad->setExtraSelections({line});
  };
  hold(8), pick({-0.6, -0.3, 0.4});
  pull(cursor + at({0.0, 0.75, 0.4}) - at({-0.6, -0.3, 0.4}), 22), mark("pose"), hold(10);
  turn(Handle::Yaw, 45, 16), mark("pose"), hold(10);
  const auto rewrite = [&](const QString& old, const QString& now) {
    QTextCursor caret = pad->document()->find(old);
    if (caret.isNull()) std::fprintf(stderr, "no %s in\n%s\n", qPrintable(old), qPrintable(pad->toPlainText())), std::exit(1);
    caret.setPosition(caret.selectionStart() + static_cast<int>(old.indexOf(": ")) + 2), caret.movePosition(QTextCursor::EndOfBlock, QTextCursor::KeepAnchor);
    QTextCursor end = caret;
    end.clearSelection();
    glide(QPointF(pad->viewport()->mapTo(front, pad->cursorRect(end).center())), 14), pressed = true;
    pad->setFocus(), pad->setTextCursor(caret), hold(4), pressed = false, mark(old.left(old.indexOf(':')));
    const QSignalBlocker quiet(pad);  // 다 칠 때까지 읽지 않는다
    for (const QChar c : now) caret.insertText(QString(c)), pad->setTextCursor(caret), hold(3);
    window->documents_.set_text(window->path_, pad->toPlainText().toStdString(), "typing"), settle(120), hold(12);
  };
  rewrite("radius: 0.06", "0.3"), rewrite("color: [0.96", "[0.2, 0.8, 0.7]"), hold(16);
}

// 숫자 앞의 화살표를 끌어 값을 to 까지
void slide(const char* field, double to, int n) {
  auto* panel = front->inspector_;
  const editor::Inspector::Row* row = nullptr;
  for (const auto& one : panel->rows_) if (one.at.back() == field) row = &one;
  if (row == nullptr) std::fprintf(stderr, "no field %s\n", field), std::exit(1);
  const editor::Keys keys = row->at;
  panel->ensureWidgetVisible(row->name, 0, 120), settle(40);
  const double from = editor::Documents::at(front->documents_.effective(front->path_), keys).as_double();
  if (!tall) glide(QPointF(row->name->mapTo(front, QPoint(row->name->width() + 8, row->name->height() / 2))), 10);
  pressed = true;
  const QPointF start = cursor;
  for (int i = 1; i <= n; ++i) {
    const double u = ease(static_cast<double>(i) / n);
    if (!tall) cursor = start + QPointF(90 * u, 0);
    panel->set(keys, srf_engine::Json(std::round((from + (to - from) * u) * 1000.0) / 1000.0)), settle(30), frame();
  }
  pressed = false;
}

// USD 물건을 끌어다 놓고, 물건 창에서 서랍을 연다
void usd(const Aim& aim) {
  files(false);
  const auto packages = with_simulator_package({});
  const auto done = export_usd(editor::alone(packages.at("srf_simulator") + "/objects/drawer_cabinet.yaml", packages, {}), art("cabinet.usdz"));
  for (const auto& note : done.notes) std::fprintf(stderr, "export: %s\n", note.c_str());
  begin("my_world.yaml", "objects: {}\n", aim, {0, 0.2, 0.4}, tall ? 2.1 : 2.4);
  hold(4);
  cursor = tall ? in_window({view->width() * 0.5, -20.0}) : QPointF(window->width() + 40.0, window->height() * 0.35);
  carried = file_icon("cabinet.usdz", {});
  QMimeData mime;
  mime.setUrls({QUrl::fromLocalFile(QString::fromStdString(done.file))});
  carry_in(mime, at({0, 0.2, 0}), 22, "cabinet"), settle(400), hold(14);
  glide(at({0, 0.2, 0.35}), 8), click(2), hold(1), click(2);  // 두 번 눌러 물건 창으로
  const auto cabinet = window->documents_.open(done.file.empty() ? "" : (std::filesystem::path(qEnvironmentVariable("HOME").toStdString()) / "Documents/srf-simulator/objects/cabinet/cabinet.yaml").string());
  for (const char* name : {"object_top_drawer", "object_middle_drawer", "object_door"}) window->documents_.set(cabinet, {"objects", name, "joint", "position"}, srf_engine::Json(0.0));  // "속성 더하기 → 관절 → 연 만큼" 을 미리
  (void)open_object(cabinet);
  { std::lock_guard<std::mutex> lock(stage->scene_.mutex); stage->scene_.look = SharedScene::Look{{0.1, 0, 0.36}, tall ? 1.55 : 1.7}; }
  view->setUpdatesEnabled(true), view->grab(), settle(100), view->setUpdatesEnabled(false);
  cursor = in_window({view->width() * 0.85, view->height() * 0.8}), hold(4);
  pull(cursor - QPointF(tall ? 300 : 480, 0), 30), hold(3);  // 앞이 보이게 돌아본다
  for (const auto& [name, open] : {std::pair{"object_top_drawer", 0.28}, {"object_middle_drawer", 0.18}, {"object_door", 1.5}}) {
    front->choose({"objects", name}), settle(60), hold(3);
    slide("position", open, 20), hold(3);
  }
  front->choose({}), settle(60), hidden = tall, hold(20);
}

// ---- 분류 라인의 디버터: 부품을 관절로 바꾸고, 범위 · 충돌 모양 · 움직임을 넣고, 라인을 돌린다 ----
// 가드 없는 벨트 컨베이어: 길이는 x, 윗면 0.75 m
std::string belt(const std::string& name, double length, double width, double speed, const std::string& pose) {
  const auto n = [](double v) { return QString::number(v, 'f', 3).toStdString(); };
  std::string out = "  " + name + ":\n    body_type: static\n    friction: 0.3\n    pose: " + pose + "\n    parts:\n";
  const std::string steel = ", color: [0.30, 0.34, 0.38], texture: package://srf_simulator/textures/metal_2.jpg, texture_size: 0.8, gloss: 0.5";
  for (const int side : {-1, 1}) {
    out += "      rail_" + std::to_string(side + 2) + ": {shape: box, size: [" + n(length) + ", 0.04, 0.14]" + steel + ", pose: {y: " + n(side * (width / 2 + 0.022)) + ", z: 0.60}}\n";
    for (int i = 0; i < 3; ++i)
      out += "      leg_" + std::to_string(side + 2) + std::to_string(i) + ": {shape: box, size: [0.05, 0.05, 0.6]" + steel + ", pose: {x: " + n((i - 1) * (length / 2 - 0.25)) + ", y: " + n(side * (width / 2 + 0.02)) + "}}\n";
  }
  out += "    objects:\n      belt:\n        body_type: dynamic\n        mass: 11\n        friction: 0.6\n        contact_shadow: none\n        joint: {type: prismatic, axis: [1, 0, 0], limit: {lower: -1, upper: 1}}\n        belt: {speed: " + n(speed) + "}\n"
         "        parts:\n          top: {shape: box, size: [" + n(length) + ", " + n(width) + ", 0.05], color: [0.22, 0.23, 0.25], texture: package://srf_simulator/textures/rubber.jpg, texture_size: 0.4, gloss: 0.15, pose: {z: 0.70}}\n";
  return out;
}

std::vector<editor::Knob> knobs() { return stage->knobs(stage->scene_.camera()); }
// 고른 관절의 손잡이를 z 축 둘레로 by (rad) 만큼 끈다
void swing_knob(editor::Knob::Kind kind, double by, int n) {
  for (const auto& knob : knobs()) {
    if (knob.kind != kind) continue;
    const auto spot = [&](double a) {
      const Vec3 arm{knob.at.x - knob.center.x, knob.at.y - knob.center.y, knob.at.z - knob.center.z};
      return at({knob.center.x + arm.x * std::cos(a) - arm.y * std::sin(a), knob.center.y + arm.x * std::sin(a) + arm.y * std::cos(a), knob.at.z});
    };
    glide(spot(0), 12), hold(2);
    pressed = true, mouse(QEvent::MouseButtonPress, Qt::LeftButton, Qt::LeftButton);
    for (int i = 1; i <= n; ++i) cursor = spot(by * ease(static_cast<double>(i) / n)), mouse(QEvent::MouseMove, Qt::NoButton, Qt::LeftButton), settle(20), frame();
    mouse(QEvent::MouseButtonRelease, Qt::LeftButton, Qt::NoButton), pressed = false, settle(60);
    return;
  }
  std::fprintf(stderr, "no knob\n"), std::exit(1);
}
// 창 안의 것에 마우스를 그대로 보낸다
void on_widget(QWidget* to, QEvent::Type type) {
  const QPointF p(to->mapFrom(front, cursor));
  pressed = type != QEvent::MouseButtonRelease;
  QMouseEvent event(type, p, to->mapToGlobal(p), type == QEvent::MouseMove ? Qt::NoButton : Qt::LeftButton, pressed ? Qt::LeftButton : Qt::NoButton, Qt::NoModifier);
  QApplication::sendEvent(to, &event);
}
void tap_on(QAbstractButton* button, const std::function<void()>& instead = {}) {
  if (button == nullptr) std::fprintf(stderr, "no button\n"), std::exit(1);
  if (!tall || whole) glide(QPointF(button->mapTo(front, button->rect().center())), 9), pressed = true, hold(2), pressed = false;
  instead ? instead() : button->click();
  settle(100), hold(2);
}
// 막대의 단추를 글쇠로 찾아 누른다
void tap(const char* shortcut) {
  for (auto* one : front->bar_->actions()) {
    if (one->shortcut() != QKeySequence(shortcut)) continue;
    auto* button = front->bar_->widgetForAction(one);
    if (!tall && button != nullptr) glide(QPointF(button->mapTo(front, button->rect().center())), 9), pressed = true, hold(2), pressed = false;
    one->trigger(), settle(80), hold(2);
    return;
  }
  std::fprintf(stderr, "no button %s\n", shortcut), std::exit(1);
}
void menu_of(const QString& button, const QString& item) {
  for (auto* one : front->bar_->findChildren<QToolButton*>()) {
    if (!one->text().startsWith(button) || one->menu() == nullptr) continue;
    QMetaObject::invokeMethod(one->menu(), "aboutToShow");
    for (auto* action : one->menu()->actions()) if (action->text().startsWith(item)) return from_menu(one, action);
    for (auto* action : one->menu()->actions()) std::fprintf(stderr, "  %s\n", qPrintable(action->text()));
  }
  std::fprintf(stderr, "no menu %s > %s\n", qPrintable(button), qPrintable(item)), std::exit(1);
}

void make(const Aim& aim) {
  files(false);
  const std::string metal = "texture: package://srf_simulator/textures/metal_2.jpg, texture_size: 0.5, gloss: 0.5";
  std::ofstream(art("diverter.yaml")) <<
    "body_type: static\nparts:\n"
    "  plate: {shape: box, size: [0.26, 0.26, 0.02], color: [0.30, 0.34, 0.38], " + metal + "}\n"
    "  post: {shape: cylinder, radius: 0.05, height: 0.62, color: [0.30, 0.34, 0.38], " + metal + ", pose: {z: 0.02}}\n"
    "  motor: {shape: box, size: [0.17, 0.17, 0.13], color: [0.16, 0.17, 0.19], roughness: 0.5, pose: {z: 0.64}}\n"
    "  arm: {shape: box, size: [0.94, 0.045, 0.11], color: [0.95, 0.62, 0.06], gloss: 0.6, roughness: 0.35, pose: {x: 0.42, z: 0.785}}\n";
  std::string world = std::string("lighting: {key: 0.7, fill: 0.35}\nobjects:\n") + kFloor + belt("line", 9.0, 0.46, 0.5, "{x: 4.3}") + belt("outfeed", 5.0, 0.8, 0.5, "{x: 5.50, y: 2.77, yaw: 1.5708}") +
    "  diverter: {extends: diverter.yaml, pose: {x: 5, y: -0.36}}\n";
  for (int i = 0; i < 6; ++i) {
    const std::string x = QString::number(4.65 - 1.0 * i, 'f', 2).toStdString();
    world += "  box_" + std::to_string(i + 1) + (i % 2 == 0
      ? ": {body_type: dynamic, mass: 0.8, friction: 0.3, shape: box, size: [0.28, 0.22, 0.2], color: [1, 1, 1], texture: package://srf_simulator/textures/cardboard_plain.jpg, texture_size: 0.3, pose: {x: " + x + ", z: 0.751}}\n"
      : ": {body_type: dynamic, mass: 0.8, friction: 0.3, shape: box, size: [0.30, 0.22, 0.15], color: [0.10, 0.34, 0.72], texture: package://srf_simulator/textures/plastic_1.jpg, texture_size: 0.3, gloss: 0.4, pose: {x: " + x + ", z: 0.751}}\n");
  }
  begin("sorting_line.yaml", world, aim, {4.9, 0.3, 0.7}, tall ? 3.2 : 3.0);
  hold(10);
  glide(at({5.35, -0.36, 0.84}), 12), click(2), hold(1), click(2);  // 두 번 눌러 물건 창으로
  if (tall) whole = true;
  (void)open_object(art("diverter.yaml"));
  { std::lock_guard<std::mutex> lock(stage->scene_.mutex); stage->scene_.look = SharedScene::Look{{0.18, 0.05, 0.62}, tall ? 1.4 : 1.35}; }
  view->setUpdatesEnabled(true), view->grab(), settle(100), view->setUpdatesEnabled(false);
  cursor = in_window({view->width() * 0.6, view->height() * 0.3}), hold(4);
  pick({0.4, 0, 0.9});
  menu_of("Joint", "Turns"), hold(5);
  tap("O"), along(Handle::X, -0.37, 16), tap("O"), hold(3);  // 관절의 자리만 기둥 위로
  swing_knob(editor::Knob::Kind::Upper, -0.66, 20), hold(4);
  tap("C"), hold(12), tap("C");
  // 움직임: 빨간 막대를 옮기고, 팔을 끌면 그 순간의 키가 찍힌다
  auto* line = front->timeline_;
  tap_on(line->findChild<QPushButton*>("make_motion"));
  const auto on_ruler = [&](double t) { return QPointF(line->sheet_->mapTo(front, QPoint(static_cast<int>(line->x_of(t)), 10))); };
  const auto head = [&](double from, double to, int n) {
    glide(on_ruler(from), 8), on_widget(line->sheet_, QEvent::MouseButtonPress);
    glide(on_ruler(to), n, [&] { on_widget(line->sheet_, QEvent::MouseMove), settle(10); }), on_widget(line->sheet_, QEvent::MouseButtonRelease), hold(2);
  };
  head(0, 0.6, 10), line->press(Qt::Key_K, {}), settle(60), hold(4);  // 여기까지는 기다린다
  head(0.6, 2.0, 14), swing_knob(editor::Knob::Kind::Position, 0.86, 20), hold(4);
  // 속도 곡선: 준비된 것을 고르고 점을 끌어 다듬는다
  glide(QPointF(line->sheet_->mapTo(front, QPoint(static_cast<int>(line->x_of(1.3)), 33))), 9);
  on_widget(line->sheet_, QEvent::MouseButtonPress), on_widget(line->sheet_, QEvent::MouseButtonRelease), settle(60);
  auto* curve = line->curve_;
  curve->beat_.stop(), popup = curve, popup_at = QPointF(front->mapFromGlobal(curve->pos()));
  popup_at.setX(std::clamp<double>(popup_at.x(), 8.0, front->width() - curve->width() - 8.0)), popup_at.setY(std::clamp<double>(popup_at.y(), 8.0, front->height() - curve->height() - 8.0));
  const auto beat = [&](int n) { for (int i = 0; i < n; ++i) curve->clock_ = std::fmod(curve->clock_ + 1.0 / 40.0, 1.0), frame(); };
  const auto in_popup = [&](QWidget* w, QPointF p) { return popup_at + QPointF(w->mapTo(curve, QPoint(0, 0))) + p; };
  beat(8);
  auto* soft = curve->findChild<QToolButton*>("curve_3");
  glide(in_popup(soft, QPointF(soft->rect().center())), 9), pressed = true, soft->click(), settle(60), beat(3), pressed = false, beat(22);
  { const auto points = AnimationConfig::curve(curve->now_).value();
    const auto send = [&](QEvent::Type type, QPointF p) { QMouseEvent event(type, p, curve->canvas_->mapToGlobal(p), Qt::LeftButton, type == QEvent::MouseButtonRelease ? Qt::NoButton : Qt::LeftButton, Qt::NoModifier); QApplication::sendEvent(curve->canvas_, &event); };
    const QPointF from = curve->place(points[2], points[3]), to = curve->place(0.35, 1.0);
    glide(in_popup(curve->canvas_, from), 9), pressed = true, send(QEvent::MouseButtonPress, from);
    for (int i = 1; i <= 14; ++i) { const QPointF p = from + (to - from) * ease(i / 14.0); cursor = in_popup(curve->canvas_, p), send(QEvent::MouseMove, p), settle(10), beat(1); }
    send(QEvent::MouseButtonRelease, to), pressed = false, beat(20); }
  popup = nullptr, curve->hide(), settle(40);
  { auto* box = line->repeat_; glide(QPointF(box->mapTo(front, box->rect().center())), 9), pressed = true, hold(2), pressed = false, box->setCurrentIndex(2), emit box->activated(2), settle(80), hold(4); }
  head(0, 2.0, 16), glide(on_ruler(2.0), 1), line->stop(), settle(40), hold(3);
  window->documents_.save(art("diverter.yaml"));
  back(), whole = false, window->choose({}), settle(300);
  aim({5.05, 0.45, 0.7}, tall ? 3.3 : 3.2, 0);
  cursor = in_window({view->width() * 0.6, view->height() * 0.2}), hold(4);
  pace = 2.0, play(true), hidden = true, hold(165);
}

// ---- GOD 모드: 도는 현장에 사람이 끼어든다 ----
void god_tool(int which) {
  auto* button = stage->god_->tools_->button(which);
  if (!tall) glide(QPointF(button->mapTo(front, button->rect().center())), 8), pressed = true, hold(2), pressed = false;
  button->click(), settle(40), hold(2);
}
// 누르자마자 떼면 치기 · 떨어뜨리기
void strike(int after) { pressed = true, mouse(QEvent::MouseButtonPress, Qt::LeftButton, Qt::LeftButton), mouse(QEvent::MouseButtonRelease, Qt::LeftButton, Qt::NoButton), hold(3), pressed = false, hold(after); }
// 누르고 있기: 바람 · 지진
void press_for(int n) { pressed = true, mouse(QEvent::MouseButtonPress, Qt::LeftButton, Qt::LeftButton), hold(n), mouse(QEvent::MouseButtonRelease, Qt::LeftButton, Qt::NoButton), pressed = false; }
void wheel(double notches) {
  const QPointF p = in_view(cursor);
  QWheelEvent event(p, view->mapToGlobal(p), {}, {0, static_cast<int>(120 * notches)}, Qt::NoButton, Qt::NoModifier, Qt::NoScrollPhase, false);
  QApplication::sendEvent(view, &event);
}
Vec3 robot_at() {
  std::size_t i = 0;
  for (const auto& object : stage->play_->world->objects()) { if (object->name == "turtlebot3_waffle_pi_1") return stage->play_->places[i]; ++i; }
  return {};
}
void god(const Aim& aim) {
  files(false);
  for (auto* dock : window->findChildren<QDockWidget*>()) dock->hide();
  const std::string o = "package://srf_simulator/objects/";
  std::string world = std::string("lighting: {key: 0.8, fill: 0.4}\nobjects:\n") + kFloor +
    "  lane_1: {extends: " + o + "floor.yaml, size: [9, 0.07, 0.0042], pose: {x: 4.5, y: -0.62}, color: [0.85, 0.62, 0.05]}\n"
    "  lane_2: {extends: " + o + "floor.yaml, size: [9, 0.07, 0.0042], pose: {x: 4.5, y: 0.62}, color: [0.85, 0.62, 0.05]}\n"
    "  pallet_1: {extends: " + o + "pallet_boxes.yaml, body_type: static, mass: null, pose: {x: 4.0, y: 1.6}, objects: {boxes: {body_type: static, mass: null}}}\n"
    "  pallet_2: {extends: " + o + "pallet_boxes.yaml, body_type: static, mass: null, pose: {x: 7.4, y: 1.9, yaw: 0.05}, objects: {boxes: {body_type: static, mass: null}}}\n"
    "  column: {extends: " + o + "steel_column.yaml, pose: {x: 5.6, y: 2.4}}\n";
  int n = 0;
  for (int level = 0; level < 4; ++level)  // 차로 끝의 상자 더미
    for (int i = 0; i < 4 - level; ++i)
      world += "  carton_" + std::to_string(++n) + ": {body_type: dynamic, mass: 0.6, friction: 0.5, shape: box, size: [0.2, 0.26, 0.2], color: [1, 1, 1], texture: package://srf_simulator/textures/cardboard_plain.jpg, texture_size: 0.3, pose: {x: 5.75, y: " + QString::number(-0.4 + 0.27 * i + 0.135 * level, 'f', 3).toStdString() + ", z: " + QString::number(0.003 + 0.2 * level, 'f', 3).toStdString() + "}}\n";
  begin("warehouse.yaml", world, aim, {4.85, 0.1, 0.2}, tall ? 2.9 : 3.1);
  window->place(with_simulator_package({}).at("srf_simulator") + "/robots/turtlebot3_waffle_pi.yaml", {4.05, 0, 0}), settle(200), window->choose({}), settle(60);
  hold(6);
  pace = 2.0, play(true);
  key(QEvent::KeyPress, Qt::Key_W), hold(14);
  for (auto* one : window->findChildren<QToolButton*>()) if (one->text().contains("GOD mode") && one->isVisibleTo(window)) { if (!tall) glide(QPointF(one->mapTo(front, one->rect().center())), 10), pressed = true, hold(2), pressed = false; break; }
  stage->god()->setChecked(true), stage->god_->timer_.stop(), settle(40), hold(4);
  // 앞에 상자를 떨어뜨린다
  god_tool(3);
  stage->god_->objects_->setCurrentIndex(stage->god_->objects_->findText("cardboard box")), stage->god_->choose_object(), settle(60), hold(2);
  { const Vec3 r = robot_at(); for (const double y : {0.0, 0.25, -0.22}) glide(at({r.x + 0.6, y, 0}), 5), strike(3); }
  hold(30);
  // 손으로 로봇을 들어 옮긴다
  key(QEvent::KeyRelease, Qt::Key_W);
  god_tool(0);
  const Vec3 r = robot_at();
  glide(at({r.x, r.y, 0.1}), 9), hold(2);
  pressed = true, mouse(QEvent::MouseButtonPress, Qt::RightButton, Qt::RightButton), hold(4);
  for (int i = 0; i < 8; ++i) wheel(1), hold(1);
  glide(at({r.x + 0.15, r.y - 0.55, 0.45}), 24, [&] { mouse(QEvent::MouseMove, Qt::NoButton, Qt::RightButton); });
  for (int i = 0; i < 8; ++i) wheel(-1), hold(1);
  mouse(QEvent::MouseButtonRelease, Qt::RightButton, Qt::NoButton), pressed = false, hold(8);
  // 망치 · 바람 · 지진
  god_tool(1), stage->god_->set_strength(120);
  glide(at({5.65, 0.0, 0.5}), 10), strike(20);
  god_tool(5 - 1), stage->god_->set_strength(60);
  glide(at({4.6, 0.35, 0.0}), 8), press_for(36), hold(20);
}

// ---- seed: 짐 하나에 다른 모양을 더하고, 월드의 seed 를 다시 뽑으면 현장이 통째로 달라진다 ----
void seed(const Aim& aim) {
  files(false);
  for (auto* dock : window->findChildren<QDockWidget*>()) dock->hide();
  const std::string o = "package://srf_simulator/objects/";
  std::string load = "body_type: static\nparts:\n";
  for (int level = 0; level < 3; ++level)
    for (int i = 0; i < 4; ++i)
      load += "  carton_" + std::to_string(level * 4 + i + 1) + ": {shape: box, size: [0.5, 0.5, 0.34], color: [1, 1, 1], texture: package://srf_simulator/textures/cardboard_plain.jpg, texture_size: 0.5, pose: {x: " + (i % 2 ? "0.255" : "-0.255") + ", y: " + (i / 2 ? "0.255" : "-0.255") + ", z: " + QString::number(0.151 + 0.342 * level, 'f', 3).toStdString() + "}}\n";
  std::ofstream(art("load.yaml")) << load << "objects:\n  pallet: {extends: " << o << "pallet.yaml, body_type: static, mass: null}\n";
  std::string world = std::string("lighting: {key: 0.8, fill: 0.4}\nobjects:\n") + kFloor;
  int n = 0;
  for (const double y : {1.0, 2.6}) for (int i = 0; i < 4; ++i) world += "  load_" + std::to_string(++n) + ": {extends: load.yaml, pose: {x: " + QString::number(3.2 + 1.5 * i, 'f', 2).toStdString() + ", y: " + QString::number(y, 'f', 2).toStdString() + "}}\n";
  world += "  forklift: {extends: " + o + "forklift.yaml, pose: {x: 4.2, y: -1.0, yaw: 0.25}}\n"
           "  bag_1: {extends: " + o + "jumbo_bag.yaml, pose: {x: 6.7, y: -0.9}}\n  bag_2: {extends: " + o + "jumbo_bag.yaml, pose: {x: 7.9, y: -0.8, yaw: 0.2}}\n"
           "  column_1: {extends: " + o + "steel_column.yaml, pose: {x: 2.6, y: 3.9}}\n  column_2: {extends: " + o + "steel_column.yaml, pose: {x: 8.4, y: 3.9}}\n"
           "one_of:\n"
           "  layout_2: {objects: {forklift: {pose: {x: 6.6, y: -1.2, yaw: 2.6}}, bag_1: {pose: {x: 3.2, y: -1.0}}, bag_2: {pose: {x: 4.4, y: -0.9}}, load_3: null, load_6: {pose: {y: 2.5, yaw: 0.2}}}}\n"
           "  layout_3: {objects: {forklift: {pose: {x: 5.3, y: -0.7, yaw: 1.5708}}, bag_1: {pose: {x: 7.6, y: -1.0}}, bag_2: null, load_1: null, load_4: {pose: {x: 7.5, y: 0.9, yaw: -0.25}}}}\n";
  if (tall) whole = true;
  const Vec3 look{5.4, 1.0, 0.45};
  begin("receiving.yaml", world, aim, look, tall ? 6.6 : 7.4);
  hold(8);
  glide(at({4.7, 1.0, 1.1}), 12), click(2), hold(1), click(2);
  auto* object = open_object(art("load.yaml"));
  for (auto* dock : object->findChildren<QDockWidget*>()) dock->hide();
  { std::lock_guard<std::mutex> lock(stage->scene_.mutex); stage->scene_.look = SharedScene::Look{{0, 0, 0.55}, tall ? 3.9 : 3.5}; }
  view->setUpdatesEnabled(true), view->grab(), settle(100), view->setUpdatesEnabled(false);
  cursor = in_window({view->width() * 0.7, view->height() * 0.3}), hold(6);
  const auto add = [&] { tap_on(front->shapes_->findChild<QToolButton*>("add_shape")), settle(150), hold(4); };
  const auto take = [&](int which) { front->choose(front->in_shape({"parts", "carton_" + std::to_string(which)})), settle(80), hold(3), front->remove(front->chosen_), settle(120), hold(4); };
  add(), take(12), take(10), take(9);                     // 헐린 짐
  add(), take(9), take(10), take(11), take(12);
  front->choose(front->in_shape({"parts", "carton_8"})), settle(80), hold(3);
  turn(Handle::Yaw, 22, 14), hold(4);
  // 탭을 오가며 본다
  auto* tabs = front->tabs_;
  front->choose({});
  for (const int i : {0, 1, 2}) glide(QPointF(tabs->mapTo(front, tabs->tabRect(i).center())), 7), pressed = true, hold(1), tabs->setCurrentIndex(i), settle(150), hold(2), pressed = false, hold(6);
  window->documents_.save(art("load.yaml"));
  back(), view->setUpdatesEnabled(false), window->choose({}), settle(300), aim(look, tall ? 6.6 : 7.4, 0), hold(10);
  auto* main = static_cast<editor::MainWindow*>(window);
  for (const int number : {4127, 903, 5510, 2248, 7331, 1816, 6402}) {
    auto* roll = window->shapes_->findChild<QToolButton*>("dice");
    tap_on(roll, [&] { main->write_seed(QString::number(number)), settle(250); }), hold(13);
  }
  hold(10);
}
