#pragma once
// 3D 지도의 점을 렌더러가 그린 그림 위에 얹는다 (bench_film · drive_film). 물체에 가린 점과 가까운 점 뒤의 점은 빼고, light(점) 만큼 비친다
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <string>
#include <vector>

#include "srf_simulator/render/scene_renderer.hpp"

struct Dot { srf_simulator::render::Vec3 at; std::array<float, 3> color; };

inline std::vector<Dot> read_dots(const std::string& file) {  // bench_dump · drive_dump 의 s_NNNN.bin
  std::ifstream in(file, std::ios::binary);
  std::uint32_t n = 0;
  in.read(reinterpret_cast<char*>(&n), 4);
  std::vector<float> p(3 * n);
  std::vector<std::uint8_t> c(3 * n);
  in.read(reinterpret_cast<char*>(p.data()), 12 * n), in.read(reinterpret_cast<char*>(c.data()), 3 * n);
  std::vector<Dot> out(n);
  for (std::size_t i = 0; i < n; ++i) out[i] = {{p[3 * i], p[3 * i + 1], p[3 * i + 2]}, {float(c[3 * i]), float(c[3 * i + 1]), float(c[3 * i + 2])}};
  return out;
}

template <class Light>
void splat(const srf_simulator::render::Camera& cam, const std::vector<Dot>& cloud, double radius, const Light& light, srf_simulator::render::Frame& frame) {
  const auto to_optical = cam.world_from_optical.inverse();
  std::vector<float> nearest(static_cast<std::size_t>(cam.width) * cam.height, 1e9F);
  for (int pass = 0; pass < 2; ++pass)
    for (const auto& d : cloud) {
      const double keep = light(d);
      if (keep < .02) continue;
      const auto o = to_optical.apply(d.at);
      if (o.z < .05) continue;
      const double u = cam.fx * o.x / o.z + cam.cx, v = cam.fy * o.y / o.z + cam.cy, r = std::max(.8, radius * cam.fx / o.z);
      const double edge = std::clamp(std::min({u / cam.width, 1 - u / cam.width, v / cam.height, 1 - v / cam.height}) / .14, 0., 1.);  // 화면 끝에서 잘린 자국이 안 남게
      for (int y = static_cast<int>(v - r); y <= static_cast<int>(v + r) + 1; ++y)
        for (int x = static_cast<int>(u - r); x <= static_cast<int>(u + r) + 1; ++x) {
          if (x < 0 || y < 0 || x >= cam.width || y >= cam.height) continue;
          const double a = std::clamp(r + .5 - std::hypot(x - u, y - v), 0., 1.) * keep * edge;
          if (a <= 0) continue;
          const std::size_t i = static_cast<std::size_t>(y) * cam.width + x;
          if (const auto z = frame.depth_mm[i]; z && z < o.z * 1000 - 4) continue;
          if (pass == 0) { nearest[i] = std::min(nearest[i], static_cast<float>(o.z)); continue; }
          if (o.z > nearest[i] + 5 * radius) continue;
          for (int k = 0; k < 3; ++k) { auto& p = frame.rgb[3 * i + k]; p = static_cast<std::uint8_t>(std::clamp(p * (1 - a) + std::min(255., d.color[k] * 1.25) * a, 0., 255.)); }
        }
    }
}
