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
  else p.drawImage(QRectF(60, 10, 200, 160), inside);
  QFont font = p.font();
  font.setPixelSize(30), font.setWeight(QFont::DemiBold), p.setFont(font), p.setPen(Qt::white);
  p.drawText(QRectF(0, 178, 320, 50), Qt::AlignCenter, name);
  return out;
}

// 내 그림을 목록에 넣고, 벽에 입히고, 공은 재질을 바꿔 본다
void paint(const Aim& aim) {
  files(true);
  const QString picture = qEnvironmentVariable("FILM_PICTURE");
  begin("gallery.yaml", "objects:\n  canvas: {body_type: static, shape: box, size: [0.06, 1.5, 1.0], color: [0.9, 0.9, 0.9], texture_size: 1.0, pose: {x: 0.6, y: 0.6}}\n  ball: {body_type: static, shape: sphere, radius: 0.42, color: [0.9, 0.9, 0.9], texture_size: 0.8, roughness: 0.8, metallic: 0.0, pose: {x: 0.2, y: -0.65}}\n", aim, {0.3, 0.1, 0.42}, tall ? 4.8 : 3.4);
  shelf("Textures"), hold(4);
  auto* library = window->library_;
  if (!tall) {
    cursor = QPointF(window->width() + 40.0, window->height() * 0.45), carried = file_icon("my-picture.jpg", QImage(picture)), pressed = true;
    glide(QPointF(library->items_->mapTo(front, library->items_->rect().center())), 20);
  }
  QMimeData mime;
  mime.setUrls({QUrl::fromLocalFile(picture)});
  QDragEnterEvent enter({300, 60}, Qt::CopyAction, &mime, Qt::LeftButton, Qt::NoModifier);
  QApplication::sendEvent(library, &enter);
  QDropEvent drop({300, 60}, Qt::CopyAction, &mime, Qt::LeftButton, Qt::NoModifier);
  QApplication::sendEvent(library, &drop), pressed = false, carried = {}, settle(200), library->pool_.waitForDone(), settle(60), hold(6);
  bring(std::filesystem::path(picture.toStdString()).stem().string(), {0.57, 0.6, 0.5}, 8, 16), hold(12);
  shelf("Textures");
  for (const char* one : {"wood_1", "leather_1", "terracotta", "metal_2"}) bring(one, {-0.1, -0.65, 0.6}, 8, 11), hold(5);
  window->choose(thing("ball")), settle(60);
  type("metallic", "1"), hold(6);
  type("roughness", "0.15"), hold(24);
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
  begin("my_world.yaml", "objects: {}\n", aim, {0, 0.2, 0.4}, tall ? 3.0 : 2.4);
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
  { std::lock_guard<std::mutex> lock(stage->scene_.mutex); stage->scene_.look = SharedScene::Look{{0.1, 0, 0.36}, tall ? 2.4 : 1.7}; }
  view->setUpdatesEnabled(true), view->grab(), settle(100), view->setUpdatesEnabled(false);
  cursor = in_window({view->width() * 0.85, view->height() * 0.8}), hold(4);
  pull(cursor - QPointF(tall ? 300 : 480, 0), 30), hold(3);  // 앞이 보이게 돌아본다
  for (const auto& [name, open] : {std::pair{"object_top_drawer", 0.28}, {"object_middle_drawer", 0.18}, {"object_door", 1.5}}) {
    front->choose({"objects", name}), settle(60), hold(3);
    slide("position", open, 20), hold(3);
  }
  front->choose({}), settle(60), hidden = tall, hold(20);
}
