# -*- coding: utf-8 -*-
"""
產出出版級《50+ 居家徒手肌力訓練手冊（基礎版+進階版+高階版）.pdf》（12 頁 A4）
整合：
1. 原手冊基礎版 10 項、進階加強版 10 項、高階挑戰版 10 項及暖身／緩和 6 項高清原圖插畫（public/assets/exercises/*.webp，共 36 張）
2. 三階段完整一週循環訓練課表、30 項升降階關節保護地圖、內建 6 首專屬運動音樂表與自律打卡表
"""

from __future__ import annotations

import base64
import html
import subprocess
import tempfile
from pathlib import Path
import pymupdf

ROOT_DIR = Path(__file__).resolve().parent.parent
WEB_IMG_DIR = ROOT_DIR / "public" / "assets" / "exercises"
OUT_PDF = ROOT_DIR / "50+ 居家徒手肌力訓練手冊（基礎版+進階版+高階版）.pdf"
EDGE_EXE = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")


def img_data_uri(name: str) -> str:
    p = WEB_IMG_DIR / f"{name}.webp"
    if not p.exists():
        return ""
    b64 = base64.b64encode(p.read_bytes()).decode("ascii")
    return f"data:image/webp;base64,{b64}"


# ---------------------------------------------------------------------------
# 繪本級向量 SVG 繪製引擎（用於暖身 3 式、緩和 3 式、高階挑戰版 10 式）
# ---------------------------------------------------------------------------
def _svg_wrap(inner: str, badge: str = "", badge_color: str = "#5A5475") -> str:
    badge_html = (
        f'<rect x="174" y="8" width="118" height="19" rx="9.5" fill="{badge_color}" />'
        f'<text x="233" y="21" text-anchor="middle" font-size="9.5" font-weight="700" fill="#FFFFFF">{html.escape(badge)}</text>'
        if badge
        else ""
    )
    return f"""
<svg viewBox="0 0 300 185" xmlns="http://www.w3.org/2000/svg" class="vec-svg">
  <defs>
    <linearGradient id="roomBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FAF7F0"/>
      <stop offset="100%" stop-color="#F1E9D8"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="300" height="170" fill="url(#roomBg)"/>
  <rect x="0" y="164" width="300" height="6" fill="#ECE4D1"/>
  <line x1="0" y1="170" x2="300" y2="170" stroke="#DDD1BC" stroke-width="1.4"/>
  <rect x="0" y="170" width="300" height="15" fill="#F2EAD8"/>
  {inner}
  {badge_html}
</svg>""".strip()


def _mat(x: float = 46, w: float = 208) -> str:
    return (
        f'<ellipse cx="{x + w / 2}" cy="168" rx="{w * 0.49}" ry="4" fill="#D5CBB4"/>'
        f'<rect x="{x}" y="156" width="{w}" height="10" rx="5" fill="#8DB39A" stroke="#5F806B" stroke-width="1.3"/>'
        f'<line x1="{x + 10}" y1="159" x2="{x + w - 10}" y2="159" stroke="#B7D4C1" stroke-width="1.4" stroke-linecap="round"/>'
        f'<circle cx="{x + 5}" cy="161" r="4.3" fill="#779E85" stroke="#5F806B" stroke-width="1"/>'
    )


def _chair(x: float, y: float, facing_right: bool = True) -> str:
    back = (
        f'<rect x="{x - 22}" y="{y - 36}" width="7" height="39" rx="3" fill="#A9825A" stroke="#7C5B3B" stroke-width="1.3"/>'
        if facing_right
        else f'<rect x="{x + 15}" y="{y - 36}" width="7" height="39" rx="3" fill="#A9825A" stroke="#7C5B3B" stroke-width="1.3"/>'
    )
    return (
        f'<ellipse cx="{x}" cy="{y + 39}" rx="24" ry="4" fill="#D5C8B0"/>'
        f"{back}"
        f'<line x1="{x - 16}" y1="{y + 8}" x2="{x - 18}" y2="{y + 38}" stroke="#A9825A" stroke-width="4.8" stroke-linecap="round"/>'
        f'<line x1="{x + 16}" y1="{y + 8}" x2="{x + 18}" y2="{y + 38}" stroke="#A9825A" stroke-width="4.8" stroke-linecap="round"/>'
        f'<line x1="{x - 17}" y1="{y + 24}" x2="{x + 17}" y2="{y + 24}" stroke="#7C5B3B" stroke-width="2.6" stroke-linecap="round"/>'
        f'<rect x="{x - 22}" y="{y}" width="44" height="9" rx="3.5" fill="#E8DCC8" stroke="#7C5B3B" stroke-width="1.3"/>'
    )


def _wall(x: float) -> str:
    return (
        f'<rect x="{x}" y="22" width="14" height="148" rx="3" fill="#DED5C5" stroke="#BEB3A0" stroke-width="1.4"/>'
        f'<line x1="{x + 4}" y1="30" x2="{x + 4}" y2="162" stroke="#EEE7D9" stroke-width="1.4"/>'
    )


def _head(cx: float, cy: float, facing_right: bool = True) -> str:
    d = 1 if facing_right else -1
    hair_back = (
        f'M {cx - 8} {cy - 3} Q {cx - 17} {cy - 1} {cx - 16} {cy + 9}'
        if facing_right
        else f'M {cx + 8} {cy - 3} Q {cx + 17} {cy - 1} {cx + 16} {cy + 9}'
    )
    return (
        f'<rect x="{cx - 3.5}" y="{cy + 7}" width="7" height="8" rx="3" fill="#DAA982"/>'
        f'<path d="{hair_back}" fill="none" stroke="#5B4334" stroke-width="5" stroke-linecap="round"/>'
        f'<circle cx="{cx}" cy="{cy}" r="10.6" fill="#F3C7A2" stroke="#3B3530" stroke-width="1.4"/>'
        f'<path d="M {cx - 10.4} {cy - 2} A 10.6 10.6 0 0 1 {cx + 10.4} {cy - 2} Q {cx} {cy - 8.5} {cx - 10.4} {cy - 2}" fill="#5B4334"/>'
        f'<circle cx="{cx + d * 4.2}" cy="{cy - 0.5}" r="1.3" fill="#2F2925"/>'
        f'<ellipse cx="{cx + d * 4.8}" cy="{cy + 2.4}" rx="2.3" ry="1.2" fill="#EB9C84" opacity="0.55"/>'
        f'<path d="M {cx + d * 1.6} {cy + 4.3} Q {cx + d * 4.4} {cy + 6.2} {cx + d * 6.6} {cy + 4.1}" fill="none" stroke="#75493A" stroke-width="1.2" stroke-linecap="round"/>'
    )


def _torso_line(x1: float, y1: float, x2: float, y2: float, color: str = "#5A5475", shade: str = "#46405D", w: float = 18.5) -> str:
    return (
        f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{shade}" stroke-width="{w + 2}" stroke-linecap="round"/>'
        f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="{w - 1.5}" stroke-linecap="round"/>'
        f'<circle cx="{x1}" cy="{y1}" r="{w * 0.43}" fill="#34414D"/>'
    )


def _torso_front(cx: float, top_y: float, color: str = "#3D6B59", shade: str = "#2C5142", h: float = 50, w: float = 28) -> str:
    x = cx - w / 2
    return (
        f'<rect x="{x}" y="{top_y}" width="{w}" height="{h}" rx="10" fill="{color}" stroke="{shade}" stroke-width="1.4"/>'
        f'<path d="M {cx - 5.5} {top_y} L {cx} {top_y + 7.5} L {cx + 5.5} {top_y}" fill="none" stroke="#FAF7F0" stroke-width="1.7" stroke-linecap="round"/>'
        f'<rect x="{x + 1}" y="{top_y + h - 7}" width="{w - 2}" height="6" rx="2.5" fill="#34414D"/>'
    )


def _leg(hx: float, hy: float, kx: float, ky: float, ax: float, ay: float, color: str = "#34414D", facing_right: bool = True, shoe: bool = True) -> str:
    d = 1 if facing_right else -1
    shoe_svg = (
        f'<path d="M {ax - 4 * d} {ay} L {ax + 12 * d} {ay + 2} Q {ax + 15 * d} {ay + 6} {ax + 11 * d} {ay + 7} L {ax - 5 * d} {ay + 7} Z" fill="#F8F7F4" stroke="#343E46" stroke-width="1.2"/>'
        f'<line x1="{ax - 5 * d}" y1="{ay + 7}" x2="{ax + 12 * d}" y2="{ay + 7}" stroke="#3F4952" stroke-width="2.2" stroke-linecap="round"/>'
        if shoe
        else ""
    )
    return (
        f'<line x1="{hx}" y1="{hy}" x2="{kx}" y2="{ky}" stroke="{color}" stroke-width="12" stroke-linecap="round"/>'
        f'<line x1="{kx}" y1="{ky}" x2="{ax}" y2="{ay}" stroke="{color}" stroke-width="9.5" stroke-linecap="round"/>'
        f'<circle cx="{kx}" cy="{ky}" r="5.2" fill="{color}"/>'
        f"{shoe_svg}"
    )


def _arm(sx: float, sy: float, ex: float, ey: float, hx: float, hy: float, sleeve_color: str = "#5A5475", skin: str = "#F3C7A2") -> str:
    slx = sx + (ex - sx) * 0.36
    sly = sy + (ey - sy) * 0.36
    return (
        f'<line x1="{sx}" y1="{sy}" x2="{ex}" y2="{ey}" stroke="{skin}" stroke-width="7" stroke-linecap="round"/>'
        f'<line x1="{ex}" y1="{ey}" x2="{hx}" y2="{hy}" stroke="{skin}" stroke-width="6" stroke-linecap="round"/>'
        f'<line x1="{sx}" y1="{sy}" x2="{slx}" y2="{sly}" stroke="{sleeve_color}" stroke-width="9.8" stroke-linecap="round"/>'
        f'<circle cx="{ex}" cy="{ey}" r="3.2" fill="{skin}"/>'
        f'<circle cx="{hx}" cy="{hy}" r="4" fill="{skin}" stroke="#B8845E" stroke-width="1.1"/>'
    )


def _arrow(x1: float, y1: float, x2: float, y2: float, color: str = "#5A5475") -> str:
    import math
    ang = math.atan2(y2 - y1, x2 - x1)
    hl = 7
    ax1 = x2 - hl * math.cos(ang - math.pi / 6)
    ay1 = y2 - hl * math.sin(ang - math.pi / 6)
    ax2 = x2 - hl * math.cos(ang + math.pi / 6)
    ay2 = y2 - hl * math.sin(ang + math.pi / 6)
    return (
        f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="2.4" stroke-linecap="round"/>'
        f'<polygon points="{x2},{y2} {ax1:.1f},{ay1:.1f} {ax2:.1f},{ay2:.1f}" fill="{color}"/>'
    )


def _glow(cx: float, cy: float, rx: float, ry: float, color: str = "#5A5475") -> str:
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{color}" opacity="0.22"/>'


def _guide(x1: float, y1: float, x2: float, y2: float, color: str = "#5A5475") -> str:
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="1.6" stroke-dasharray="4 4" opacity="0.7"/>'


def routine_svg(rid: str) -> str:
    if rid == "warmup_march":
        inner = (
            '<ellipse cx="150" cy="171" rx="54" ry="5" fill="#D9CEB6"/>'
            + _glow(150, 128, 22, 16, "#3D6B59")
            + _leg(142, 110, 128, 122, 134, 150, "#3D6B59", False)
            + _leg(158, 110, 162, 138, 160, 165, "#617282", True)
            + _torso_front(150, 62, "#3D6B59", "#2C5142")
            + _arm(136, 69, 122, 82, 116, 94, "#3D6B59")
            + _arm(164, 69, 178, 78, 185, 86, "#3D6B59")
            + _head(150, 44, True)
            + _arrow(110, 146, 110, 118, "#3D6B59")
        )
        return _svg_wrap(inner, "左右交替踏步", "#3D6B59")
    if rid == "warmup_shoulder":
        inner = (
            '<ellipse cx="150" cy="171" rx="48" ry="5" fill="#D9CEB6"/>'
            + _glow(150, 68, 28, 12, "#3D6B59")
            + _leg(142, 114, 141, 139, 140, 165, "#34414D", False)
            + _leg(158, 114, 159, 139, 160, 165, "#617282", True)
            + _torso_front(150, 64, "#3D6B59", "#2C5142")
            + '<circle cx="115" cy="74" r="14.5" fill="none" stroke="#3D6B59" stroke-width="2" stroke-dasharray="4 3"/>'
            + '<circle cx="185" cy="74" r="14.5" fill="none" stroke="#3D6B59" stroke-width="2" stroke-dasharray="4 3"/>'
            + _arm(136, 70, 115, 74, 134, 66, "#3D6B59")
            + _arm(164, 70, 185, 74, 166, 66, "#3D6B59")
            + _head(150, 46, True)
        )
        return _svg_wrap(inner, "前後各繞 10 圈", "#3D6B59")
    if rid == "warmup_ankle_leg":
        inner = (
            '<ellipse cx="150" cy="171" rx="58" ry="5" fill="#D9CEB6"/>'
            + _chair(192, 130, True)
            + _glow(162, 150, 16, 12, "#3D6B59")
            + _leg(138, 106, 138, 136, 138, 165, "#34414D", True)
            + _leg(146, 106, 158, 132, 168, 153, "#3D6B59", True)
            + _torso_line(142, 106, 145, 62, "#3D6B59", "#2C5142")
            + _arm(147, 67, 162, 82, 173, 94, "#3D6B59")
            + _head(145, 44, True)
            + '<circle cx="170" cy="153" r="9.5" fill="none" stroke="#3D6B59" stroke-width="2" stroke-dasharray="3 3"/>'
        )
        return _svg_wrap(inner, "扶椅轉踝輕踢", "#3D6B59")
    if rid == "cooldown_calf":
        inner = (
            _wall(206)
            + '<ellipse cx="145" cy="171" rx="58" ry="5" fill="#D9CEB6"/>'
            + _glow(120, 138, 12, 20, "#3D6B59")
            + _guide(102, 165, 172, 54, "#3D6B59")
            + _leg(148, 106, 173, 134, 168, 165, "#617282", True)
            + _leg(144, 106, 123, 135, 102, 165, "#3D6B59", True)
            + _torso_line(146, 106, 168, 68, "#3D6B59", "#2C5142")
            + _arm(166, 70, 186, 74, 205, 78, "#3D6B59")
            + _head(172, 50, True)
        )
        return _svg_wrap(inner, "後腳跟踩實地板", "#3D6B59")
    if rid == "cooldown_glute":
        inner = (
            '<ellipse cx="152" cy="171" rx="56" ry="5" fill="#D9CEB6"/>'
            + _chair(136, 130, True)
            + _glow(146, 126, 18, 14, "#3D6B59")
            + _leg(142, 126, 172, 130, 174, 165, "#617282", True)
            + _leg(142, 126, 160, 104, 156, 138, "#3D6B59", True)
            + _torso_line(138, 124, 136, 74, "#3D6B59", "#2C5142")
            + _arm(140, 78, 152, 92, 159, 103, "#3D6B59")
            + _head(136, 56, True)
            + _arrow(176, 140, 162, 114, "#3D6B59")
        )
        return _svg_wrap(inner, "左右各抱膝 25 秒", "#3D6B59")
    # cooldown_chest
    inner = (
        '<ellipse cx="150" cy="171" rx="48" ry="5" fill="#D9CEB6"/>'
        + _glow(150, 82, 26, 18, "#3D6B59")
        + _leg(142, 114, 141, 139, 140, 165, "#34414D", False)
        + _leg(158, 114, 159, 139, 160, 165, "#617282", True)
        + _torso_front(150, 64, "#3D6B59", "#2C5142")
        + _arm(138, 72, 124, 98, 148, 108, "#3D6B59")
        + _arm(162, 72, 176, 98, 152, 108, "#3D6B59")
        + _head(150, 46, True)
        + _arrow(114, 86, 96, 82, "#3D6B59")
        + _arrow(186, 86, 204, 82, "#3D6B59")
    )
    return _svg_wrap(inner, "擴胸舒展肩頸", "#3D6B59")


def expert_svg(eid: str) -> str:
    p = "#5A5475"
    ps = "#46405D"
    if eid == "expert_01":
        inner = (
            '<ellipse cx="150" cy="171" rx="66" ry="5" fill="#D9CEB6"/>'
            + _chair(104, 130, True)
            + _glow(162, 132, 22, 16, p)
            + _guide(178, 84, 178, 165, p)
            + _leg(146, 124, 126, 141, 106, 126, "#617282", True)
            + _leg(152, 124, 179, 139, 178, 165, "#34414D", True)
            + _torso_line(150, 122, 152, 80, p, ps)
            + _arm(152, 86, 140, 104, 148, 116, p)
            + _head(152, 62, True)
            + _arrow(196, 96, 196, 128, p)
        )
        return _svg_wrap(inner, "單邊完成換腳", p)
    if eid == "expert_02":
        inner = (
            '<ellipse cx="150" cy="171" rx="58" ry="5" fill="#D9CEB6"/>'
            + _chair(192, 130, True)
            + _glow(138, 130, 12, 18, p)
            + _leg(138, 94, 139, 122, 138, 150, "#34414D", True, False)
            + '<path d="M 134 150 L 146 156 L 152 156" fill="none" stroke="#F8F7F4" stroke-width="5.5" stroke-linecap="round"/>'
            + _leg(136, 94, 122, 120, 112, 132, "#617282", True)
            + _torso_line(138, 92, 140, 50, p, ps)
            + _arm(142, 54, 160, 78, 173, 94, p)
            + _head(140, 32, True)
            + _arrow(114, 130, 114, 156, p)
        )
        return _svg_wrap(inner, "頂點停2秒・慢放3秒", p)
    if eid == "expert_03":
        inner = (
            '<ellipse cx="150" cy="171" rx="68" ry="5" fill="#D9CEB6"/>'
            + _glow(156, 110, 24, 16, p)
            + _leg(148, 106, 162, 135, 160, 165, "#34414D", True)
            + _leg(146, 106, 174, 96, 174, 132, p, True)
            + _torso_line(148, 106, 148, 62, p, ps)
            + _arm(150, 68, 158, 74, 166, 72, p)
            + _head(148, 44, True)
            + _arrow(196, 134, 196, 92, p)
        )
        return _svg_wrap(inner, "單腳推起高抬膝", p)
    if eid == "expert_04":
        inner = (
            '<ellipse cx="150" cy="171" rx="78" ry="5" fill="#D9CEB6"/>'
            + _glow(124, 128, 24, 16, p)
            + _leg(118, 118, 112, 141, 108, 165, p, False)
            + _leg(128, 118, 159, 141, 190, 165, "#34414D", True)
            + _torso_front(122, 74, p, ps, 46, 28)
            + _arm(110, 82, 116, 98, 122, 102, p)
            + _arm(134, 82, 128, 98, 122, 102, p)
            + _head(122, 58, True)
            + _arrow(156, 62, 194, 62, p)
        )
        return _svg_wrap(inner, "低重心左右滑步", p)
    if eid == "expert_05":
        inner = (
            _mat(44, 212)
            + _chair(196, 126, False)
            + _glow(144, 126, 20, 12, p)
            + _guide(94, 148, 196, 76, p)
            + _leg(142, 126, 170, 118, 184, 126, "#34414D", True)
            + _leg(144, 126, 172, 102, 202, 76, p, True)
            + _torso_line(146, 126, 94, 148, p, ps)
            + _head(76, 144, True)
            + _arrow(144, 108, 144, 82, p)
        )
        return _svg_wrap(inner, "單腳踩椅推高臀", p)
    if eid == "expert_06":
        inner = (
            _mat(48, 204)
            + _glow(182, 126, 18, 14, p)
            + _guide(76, 152, 196, 118, p)
            + _leg(124, 138, 100, 145, 76, 152, "#34414D", False)
            + _torso_line(122, 138, 188, 122, p, ps)
            + _arm(186, 124, 176, 139, 192, 154, p)
            + _head(202, 112, True)
            + _arrow(158, 108, 158, 82, p)
        )
        return _svg_wrap(inner, "手肘 45° 不塌腰", p)
    if eid == "expert_07":
        inner = (
            _mat(48, 204)
            + _glow(162, 134, 28, 12, p)
            + _leg(142, 148, 112, 140, 82, 132, "#34414D", False)
            + _torso_line(138, 148, 190, 128, p, ps)
            + _arm(184, 126, 190, 108, 208, 96, p)
            + _head(204, 116, True)
            + _arrow(86, 122, 86, 98, p)
            + _arrow(212, 88, 212, 66, p)
        )
        return _svg_wrap(inner, "Y→T→W 夾背2秒", p)
    if eid == "expert_08":
        inner = (
            '<ellipse cx="155" cy="171" rx="68" ry="5" fill="#D9CEB6"/>'
            + _chair(104, 126, True)
            + _glow(130, 112, 14, 16, p)
            + _leg(140, 144, 174, 154, 208, 164, "#34414D", True)
            + _torso_line(142, 142, 142, 100, p, ps)
            + _arm(140, 104, 122, 117, 122, 126, p)
            + _head(142, 84, True)
            + _arrow(168, 88, 168, 118, p)
        )
        return _svg_wrap(inner, "直腿撐體下沉", p)
    if eid == "expert_09":
        inner = (
            _mat(48, 204)
            + _glow(156, 119, 34, 14, p)
            + _guide(78, 152, 200, 114, p)
            + _leg(144, 122, 112, 137, 80, 152, "#617282", False)
            + _leg(144, 121, 111, 126, 78, 131, p, False)
            + _torso_line(140, 121, 196, 115, p, ps)
            + _arm(194, 119, 194, 152, 214, 152, p)
            + _head(210, 107, True)
            + _arrow(70, 144, 70, 116, p)
        )
        return _svg_wrap(inner, "交替抬離約 15cm", p)
    # expert_10
    inner = (
        _mat(48, 204)
        + _glow(158, 106, 26, 14, p)
        + _guide(78, 142, 202, 92, p)
        + _leg(136, 108, 109, 130, 82, 152, "#34414D", True)
        + _leg(136, 108, 146, 128, 136, 152, p, True)
        + _torso_line(134, 108, 196, 96, p, ps)
        + _arm(194, 98, 196, 126, 198, 154, p)
        + _head(212, 86, True)
        + _arrow(102, 134, 146, 122, p)
    )
    return _svg_wrap(inner, "膝蓋交叉對側肘", p)


def build_html() -> str:
    # 載入全套 36 張手冊高清 WebP 原圖
    basic_imgs = {i: img_data_uri(f"basic_{i:02d}") for i in range(1, 11)}
    adv_imgs = {i: img_data_uri(f"adv_{i:02d}") for i in range(1, 11)}
    expert_imgs = {i: img_data_uri(f"expert_{i:02d}") for i in range(1, 11)}
    routine_imgs = {
        rid: img_data_uri(rid)
        for rid in [
            "warmup_march",
            "warmup_shoulder",
            "warmup_ankle_leg",
            "cooldown_calf",
            "cooldown_glute",
            "cooldown_chest",
        ]
    }

    basic_exercises = [
        (1, "椅子坐站", "Chair Squat", "下肢與臀部", "穩固椅子", "強化走路、爬樓梯與日常起身能力，預防跌倒。", "坐在穩固椅子前緣、雙腳與肩同寬，身體微前傾用大腿與臀部發力站起，再慢慢控制坐下（臀部輕觸椅面即起）。", "站起用力時吐氣，慢慢坐下時吸氣", "椅子務必穩固不滑動；膝蓋朝向腳尖方向，切勿憋氣。"),
        (2, "扶椅踮腳尖", "Calf Raise", "下肢與臀部", "穩固椅子或牆面", "訓練小腿肌力、下肢血液循環與腳踝穩定度。", "雙手輕扶椅背或牆面，腳跟慢慢墊高至最高點停留 1 秒，再緩慢放下。", "墊高腳跟時吐氣，緩慢放下時吸氣", "雙手輕扶保持平衡即可，不要把全身重量壓在椅背上。"),
        (3, "扶椅側抬腿", "Side Leg Raise", "下肢與臀部", "穩固椅子", "強化臀中肌與骨盆左右穩定，行走更平穩。", "手扶椅背站直，單腳向側面緩慢抬起，身體保持正直不歪斜再放下。左右腳各做完算 1 組。", "側抬時吐氣，慢慢收回時吸氣", "上半身不要向對側歪斜借力，幅度以骨盆穩定為準。"),
        (4, "扶椅後抬腿", "Hip Extension", "下肢與臀部", "穩固椅子", "強化臀大肌與站姿推進力，支撐腰椎穩定。", "手扶椅背站直，膝蓋伸直將單腳向後方緩慢抬起（感受臀部收緊）後放下。左右腳各做完算 1 組。", "向後抬起時吐氣，慢慢放下時吸氣", "抬腿高度不用太高，避免下背過度反弓造成腰部壓力。"),
        (5, "微蹲靜止", "Wall Sit / Half Squat Hold", "下肢與臀部", "平整牆面", "溫和強化大腿前側肌耐力，安全分攤膝關節負荷。", "背靠牆壁雙腳向前踩半步，慢慢往下滑至膝蓋微彎不痛的角度，維持 15～30 秒。", "保持自然穩定呼吸，切勿憋氣", "膝蓋切勿超過腳尖過多；若膝蓋微痠請立刻減小下蹲深度。"),
        (6, "靠牆伏地挺身", "Wall Push-up", "上肢與背部", "平整牆面", "安全訓練胸大肌、肩膀前側與手臂推力。", "面對牆壁站立、雙手與肩同寬扶牆，全身呈一直線慢慢彎手肘靠近牆面，再用力推回。", "靠近牆面時吸氣，推回原位時吐氣", "手肘微朝下 45 度夾緊，腰部保持緊實不塌陷。"),
        (7, "W 字背肌收縮", "Wall Angels / W-Squeeze", "上肢與背部", "徒手或靠牆", "改善圓肩駝背，強化上背肌群讓體態更挺拔。", "站直或背靠牆，雙手舉起呈「W」字型，將肩胛骨向中間夾緊下沉，停留 2 秒再放鬆。", "夾緊肩胛骨時吐氣，放鬆收回時吸氣", "肩膀保持下沉遠離耳朵，不聳肩、不抬下巴。"),
        (8, "徒手肩推", "Overhead Reach / Arm Press", "上肢與背部", "徒手", "維持肩關節活動度與上肢高舉取物肌力。", "站姿或坐姿挺胸，雙手握拳放在肩膀兩側，慢慢向上推舉伸直（不聳肩），再緩慢收回。", "向上推舉時吐氣，緩慢收回時吸氣", "推舉時核心微收不仰腰；有五十肩者請以不痛高度為限。"),
        (9, "鳥狗式（扶椅版）", "Bird-Dog (Chair Version)", "核心與平衡", "穩固椅子", "免跪地保護膝蓋，同時鍛鍊核心與對側協調。", "雙手撐在穩固椅面或床緣，核心微收不塌腰，輪流將「右手與左腳」向前後延伸打直，停 2 秒換邊。", "四肢延伸打直時吐氣，收回換邊時吸氣", "椅面務必靠牆穩固；延伸時骨盆維持水平不歪斜。"),
        (10, "死蟲式（仰躺版）", "Dead Bug", "核心與平衡", "瑜珈墊或床面", "極為安全不傷腰椎，有效鍛鍊深層腹橫肌。", "仰躺屈膝、下背貼平墊面，雙手舉向天花板，輪流將單腳往下點地並對側手往頭頂延伸。", "手腳延伸時吐氣，收回起始位時吸氣", "下背必須始終輕貼墊面不懸空；若覺腰部吃力，腳點近一點即可。"),
    ]

    adv_exercises = [
        (1, "徒手深蹲", "Air Squat", "椅子坐站", "下肢與臀部", "徒手", "雙腳與肩同寬、腳尖微外八，臀部後推下蹲至大腿近平行地面，雙手前伸保持平衡，用臀腿發力站起。", "下蹲時吸氣，臀腿發力站起時吐氣", "膝蓋與腳尖方向一致不內夾，下蹲慢（約 2 秒）、站起穩。"),
        (2, "單腳踮腳尖", "Single-Leg Calf Raise", "扶椅踮腳尖", "下肢與臀部", "穩固椅子", "輕扶椅背單腳站立（另一腳微離地），支撐腳腳跟盡量墊高至最高點停留 1 秒，再緩慢放下。左右腳各做完算 1 組。", "墊高腳跟時吐氣，緩慢放下時吸氣", "單側承受全身重量，如有搖晃請保持雙手輕扶椅背安全進行。"),
        (3, "後跨弓箭步", "Reverse Lunge", "微蹲靜止", "下肢與臀部", "徒手", "站姿單腳向後跨一大步順勢下蹲，雙膝約呈 90 度（後膝輕懸空不撞地），用前腳推回站姿換邊。", "後跨下蹲時吸氣，前腳發力推回時吐氣", "後跨比前跨更保護膝蓋；若平衡不穩可手扶牆或椅背。"),
        (4, "側弓箭步", "Side Lunge", "扶椅側抬腿", "下肢與臀部", "徒手", "大幅向側邊跨步並彎曲該側膝蓋、臀部後坐，對側腿伸直感受內側伸展，推回原位左右交替。", "向側下蹲時吸氣，用力推回站姿時吐氣", "膝蓋對準腳尖方向，跨步寬度以自身舒適、腳底踩平為準。"),
        (5, "單腳臀橋", "Single-Leg Glute Bridge", "扶椅後抬腿", "下肢與臀部", "瑜珈墊", "仰躺屈膝將一腳伸直抬高，支撐腳腳跟踩實推高臀部，使肩、骨盆與膝呈一直線，頂點停 1 秒下放。左右腳各做完算 1 組。", "推高臀部時吐氣，緩慢放下時吸氣", "避免過度拱腰，專注用臀大肌發力推起。"),
        (6, "跪姿伏地挺身", "Knee Push-up", "靠牆伏地挺身", "上肢與背部", "瑜珈墊", "雙膝著地、雙手略寬於肩撐地，頭、背、臀、膝呈一直線，屈肘讓胸口靠近地面再推起。", "屈肘下降時吸氣，推起回原位時吐氣", "手肘與身體夾角約 45 度，切勿過度外開或塌腰。"),
        (7, "俯臥超人式", "Superman / Prone W-Lift", "W 字背肌收縮", "上肢與背部", "瑜珈墊", "俯臥墊上雙臂呈 W 字，吐氣同時將胸口、雙臂與雙腿微抬離地，肩胛骨夾緊停 2 秒再放下。", "抬起夾背時吐氣，緩慢放下時吸氣", "視線自然看向下前方地板，不要過度抬頭折頸。"),
        (8, "椅緣撐體", "Chair Tricep Dips", "徒手肩推", "上肢與背部", "靠牆穩固椅子", "背對靠牆穩固椅子，雙手反撐椅緣、臀部離椅，屈肘垂直下沉至上手臂近水平再推起（膝微彎較省力）。", "身體下沉時吸氣，用力推起時吐氣", "肩膀保持下沉不聳肩；若肩膀不適可減小下沉幅度。"),
        (9, "標準棒式", "Forearm Plank", "鳥狗式（扶椅版）", "核心與心肺", "瑜珈墊", "前臂撐地（手肘在肩正下方）、腳尖點地，收緊腹臀讓全身呈一直線，維持 30～45 秒。", "保持規律深長呼吸，絕對不可憋氣", "切勿塌腰或臀部翹太高；若下背微痠請立即退回膝蓋著地或停止。"),
        (10, "慢速登山者", "Slow Mountain Climber", "死蟲式（仰躺版）", "核心與心肺", "瑜珈墊", "高棒式雙手撐地、身體穩定不晃，核心收緊，輪流將左右膝蓋慢慢拉向胸口（每組共 20 次）。", "提膝向前時吐氣，收回踏穩時吸氣", "全程速度放慢控制，避免臀部上下彈跳或手腕過度受壓。"),
    ]

    expert_exercises = [
        (1, "保加利亞分腿蹲", "Bulgarian Split Squat", "徒手深蹲", "下肢與臀部", "穩固椅子", "單腿深度強化股四頭肌、臀大肌與單腳重心平衡。", "背對穩固椅子站立，單腳腳背輕放椅面上，前腳跨穩後緩慢下蹲至前大腿接近平行地面，再用前腳臀腿發力推起。左右腳各做完算 1 組。", "緩慢下蹲時吸氣，前腳發力站起時吐氣", "椅子務必靠牆防滑；前膝與腳尖同向不內夾，身旁可扶牆輔助平衡。"),
        (2, "慢放單腳踮腳尖", "Eccentric Single-Leg Calf Raise", "單腳踮腳尖", "下肢與臀部", "穩固椅子", "強化阿基里斯腱韌性、小腿深層離心控制與單腳腳踝穩定。", "輕扶椅背單腳站立，墊高至最高點收緊小腿停留 2 秒，再花約 3 秒慢速控制下放腳跟。左右腳各做完算 1 組。", "墊高停留時吐氣，慢放 3 秒下降時深吸氣", "維持軀幹直立不駝背，手輕扶椅背保持安全穩定即可。"),
        (3, "後跨弓箭步提膝", "Reverse Lunge to Knee Drive", "後跨弓箭步", "下肢與臀部", "徒手", "結合臀腿力量與動態單腳平衡，大幅提升跨步與防跌反應。", "站姿單腳向後跨步下蹲呈 90 度，再由前腳發力推起並順勢將後腳膝蓋高抬至腰前停留 1 秒。左右邊各做完算 1 組。", "後跨下蹲吸氣，推起提膝時有力吐氣", "核心收緊穩定軀幹，若平衡感不足可先於身側放置椅子輕扶。"),
        (4, "滑步側弓箭步交替", "Alternating Deep Side Lunge", "側弓箭步", "下肢與臀部", "徒手", "強化大腿內外側肌群彈性、髖關節靈活度與側向爆發力。", "雙腳寬站，重心流暢往左側深蹲坐臀、右腿伸直，再順勢低重心滑移換至右側深蹲，左右流暢交替控制。", "向兩側坐下時吸氣，重心轉換推起時吐氣", "雙腳腳掌踩實地面、膝蓋對準腳尖方向，切勿勉強過度下壓。"),
        (5, "高架單腳臀橋", "Elevated Single-Leg Glute Bridge", "單腳臀橋", "下肢與臀部", "穩固椅子與瑜珈墊", "加大髖伸幅度與腿後肌群徵招，強效保護腰椎與膝後側。", "仰躺於瑜珈墊，單腳腳跟踩在靠牆穩固椅面上、另一腳伸直朝上，臀部發力將骨盆推高呈直線後停留 1 秒再慢放。左右腳各做完算 1 組。", "臀部推高收緊時吐氣，緩慢下放時吸氣", "椅子務必靠牆或抵住家具防滑動，避免用下背硬頂。"),
        (6, "標準伏地挺身", "Standard Push-up", "跪姿伏地挺身", "上肢與背部", "瑜珈墊", "全身連動對抗完整體重負荷，雕塑胸肩臂線條與核心張力。", "雙手略寬於肩撐地、雙腳腳尖點地，頭肩臀腳呈一直線，核心收緊屈肘下降至胸口接近地面再穩定推起。", "屈肘下降時吸氣，用力推起時吐氣", "手肘夾角約 45 度不外張，切勿塌腰；若手腕不適可改回跪姿伏地挺身。"),
        (7, "超人式 Y-T-W 複合背肌", "Prone Y-T-W Back Raise", "俯臥超人式", "上肢與背部", "瑜珈墊", "多角度深層啟動上背、中下斜方肌與旋轉肌袖，打造挺拔儀態。", "俯臥墊上微微抬起胸口，雙臂依序由前方 Y 字展開成 T 字再向後夾緊成 W 字停留 2 秒，感受整個背部發力收縮後慢放。", "手臂展開夾背停留時吐氣，收回放鬆時吸氣", "視線保持看向墊面斜前方，不仰頭擠壓頸椎。"),
        (8, "直腿椅緣撐體", "Straight-Leg Chair Dips", "椅緣撐體", "上肢與背部", "靠牆穩固椅子", "雙腿伸直大幅提高上肢負荷，深度鍛鍊三頭肌與肩前側控制力。", "背對靠牆椅子雙手反撐椅面，雙腿完全向前伸直腳跟著地，屈肘垂直下沉至上手臂接近水平再全力推起。", "身體下沉時吸氣，推起伸直時吐氣", "保持肩膀下沉遠離耳朵、背部貼近椅緣；肩前不適請立刻微彎膝蓋降階。"),
        (9, "動態棒式輪流抬腳", "Plank Leg Lifts", "標準棒式", "核心與心肺", "瑜珈墊", "在棒式抗旋轉張力下加入臀腿交替抬起，強效穩固骨盆與核心。", "前臂撐地呈標準棒式，維持骨盆與腰部完全不動，輪流將左腳與右腳微微抬離地面約 15 公分並停留 1 秒後放下。", "單腳抬離時吐氣，放回墊面時吸氣，切勿憋氣", "抬腳高度不需高，重點在於腰椎不塌陷、臀部不左右搖晃。"),
        (10, "交叉慢速登山者", "Cross-Body Mountain Climber", "慢速登山者", "核心與心肺", "瑜珈墊", "加入旋轉軌跡深度啟動腹斜肌、核心協調與心肺燃脂。", "雙手撐地呈高棒式，核心收緊，輪流將左膝斜向拉往右手肘、右膝斜向拉往左手肘，速度放慢精準控制。", "交叉提膝扭轉時吐氣，腳放回時吸氣", "保持雙肩穩定在手腕正上方，手腕痠痛請立即改回仰躺死蟲式或標準登山者。"),
    ]

    progression_rows = [
        (1, "下肢與臀部", "椅子坐站", "徒手深蹲", "保加利亞分腿蹲", "膝蓋 (Knee)", "椅面輔助 → 自由深蹲 → 後腳架高單腿控制"),
        (2, "下肢與臀部", "扶椅踮腳尖", "單腳踮腳尖", "慢放單腳踮腳尖", "腳踝 (Ankle)", "雙腳扶椅 → 單腳負荷 → 頂點停留 2 秒＋離心慢放 3 秒"),
        (3, "下肢與臀部", "扶椅側抬腿", "側弓箭步", "滑步側弓箭步交替", "膝蓋 (Knee)", "原地側抬啟動臀中肌 → 側跨蹲 → 低重心流暢滑移"),
        (4, "下肢與臀部", "扶椅後抬腿", "單腳臀橋", "高架單腳臀橋", "腰背 / 膝蓋", "站姿後抬臀 → 墊上單腳推髖 → 腳架高擴大髖伸幅度"),
        (5, "下肢與臀部", "微蹲靜止", "後跨弓箭步", "後跨弓箭步提膝", "膝蓋 (Knee)", "靠牆靜態耐力 → 後跨雙腿離心 → 推起結合單腳提膝平衡"),
        (6, "上肢與背部", "靠牆伏地挺身", "跪姿伏地挺身", "標準伏地挺身", "肩膀 / 手腕 / 腰背", "立姿斜推牆 → 跪姿減重撐地 → 腳尖支撐全身直線"),
        (7, "上肢與背部", "W 字背肌收縮", "俯臥超人式", "超人式 Y-T-W 複合背肌", "肩膀 / 腰背", "站姿夾背 → 俯臥對抗重力 → Y/T/W 多角度旋轉肌袖強化"),
        (8, "上肢與背部", "徒手肩推", "椅緣撐體", "直腿椅緣撐體", "肩膀 / 手腕", "無負重上舉 → 屈膝半重撐體 → 直腿高負荷三頭肌鍛鍊"),
        (9, "核心與心肺", "鳥狗式（扶椅版）", "標準棒式", "動態棒式輪流抬腳", "腰背 / 手腕 / 肩膀", "扶椅免跪對側延伸 → 靜態抗重力 → 單腳離地抗旋轉"),
        (10, "核心與心肺", "死蟲式（仰躺版）", "慢速登山者", "交叉慢速登山者", "腰背 / 手腕 / 肩膀", "仰躺護腰核心 → 高棒式垂直提膝 → 斜向旋轉腹斜肌強化"),
    ]

    # ---------- 組合各頁 HTML ----------
    warmup_cards = "".join(
        f"""
        <div class="mini-card">
          <img src="{routine_imgs[rid]}" alt="{title}" class="mini-img"/>
          <div class="mini-title">{title}</div>
          <div class="mini-meta">{sec} ｜ {br}</div>
        </div>
        """
        for rid, title, sec, br in [
            ("warmup_march", "暖身 1. 原地輕鬆踏步", "60 秒", "自然微笑深呼吸"),
            ("warmup_shoulder", "暖身 2. 繞肩 10 圈放鬆", "60 秒", "上吸氣、後下吐氣"),
            ("warmup_ankle_leg", "暖身 3. 扶椅轉踝與輕踢", "60 秒", "慢節奏順暢呼吸"),
            ("cooldown_calf", "緩和 1. 扶牆伸展小腿", "50 秒", "深吸慢吐放鬆"),
            ("cooldown_glute", "緩和 2. 坐姿抱膝伸展臀部", "50 秒", "吐氣輕往內帶"),
            ("cooldown_chest", "緩和 3. 背後互扣擴胸", "50 秒", "吸氣擴胸吐氣鬆"),
        ]
    )

    builtin_music_rows = "".join(
        f'<tr><td><b>♫ {name}</b></td><td>{bpm}</td><td>{mood}</td></tr>'
        for name, bpm, mood in [
            ("Standing Tall（預設）", "穩定步行節奏", "從容展開今日主訓練、下肢站姿發力陪伴"),
            ("Velvet Morning Stride", "輕快律動感", "適合週一／週四下肢日與週三散步暖身"),
            ("Cedar Tides", "沈靜穩定節奏", "適合靜態維持（微蹲、棒式）與深長呼吸調整"),
            ("Spine of the Oak", "穩重支撐節奏", "適合上背挺拔、W 字背肌、超人式與推舉動作"),
            ("Breathe Out the Heavy Light", "舒緩延展感", "適合訓練後緩和伸展與週日身心放鬆打卡"),
            ("Between the Floorboards", "溫暖平穩步伐", "適合週六全身循環與日常輕鬆居家活動"),
        ]
    )

    def ex_item_html(idx: int, name: str, en: str, part: str, equip: str, detail: str, breath: str, safety: str, upgrade_from: str | None = None, tier_cls: str = "basic") -> str:
        sub_badge = f'<span class="upgrade-tag">升級自：{html.escape(upgrade_from)}</span>' if upgrade_from else f'<span class="part-tag">{html.escape(part)}・{html.escape(equip)}</span>'
        return f"""
        <div class="ex-item {tier_cls}">
          <div class="ex-head">
            <span class="ex-num {tier_cls}">{idx}</span>
            <span class="ex-name">{html.escape(name)} <small>（{html.escape(en)}）</small></span>
            {sub_badge}
          </div>
          <p class="ex-body">{html.escape(detail)}</p>
          <div class="ex-cues">
            <span><b>呼吸：</b>{html.escape(breath)}</span>
            <span class="sep">｜</span>
            <span><b>提醒：</b>{html.escape(safety)}</span>
          </div>
        </div>
        """

    basic_list_html = "".join(
        ex_item_html(i, n, en, pt, eq, f"{ben} {inst}", br, sf, None, "basic")
        for i, n, en, pt, eq, ben, inst, br, sf in basic_exercises
    )

    adv_list_html = "".join(
        ex_item_html(i, n, en, pt, eq, inst, br, sf, upg, "adv")
        for i, n, en, upg, pt, eq, inst, br, sf in adv_exercises
    )

    expert_list_html = "".join(
        ex_item_html(i, n, en, pt, eq, f"{ben} {inst}", br, sf, upg, "expert")
        for i, n, en, upg, pt, eq, ben, inst, br, sf in expert_exercises
    )

    basic_grid = "".join(
        f"""
        <div class="fig-cell">
          <div class="fig-label"><span class="num-pill basic">{i}</span> {n} <small>({en})</small></div>
          <img src="{basic_imgs[i]}" alt="{n}" class="fig-img"/>
        </div>
        """
        for i, n, en, *_ in basic_exercises
    )

    adv_grid = "".join(
        f"""
        <div class="fig-cell">
          <div class="fig-label"><span class="num-pill adv">{i}</span> {n} <small>({en})</small></div>
          <img src="{adv_imgs[i]}" alt="{n}" class="fig-img"/>
        </div>
        """
        for i, n, en, *_ in adv_exercises
    )

    expert_grid = "".join(
        f"""
        <div class="fig-cell">
          <div class="fig-label"><span class="num-pill expert">{i}</span> {n} <small>({en})</small></div>
          <img src="{expert_imgs[i]}" alt="{n}" class="fig-img"/>
        </div>
        """
        for i, n, en, *_ in expert_exercises
    )

    def schedule_rows(rows: list[tuple[str, str, str, str]]) -> str:
        out = []
        for day, theme, acts, sets in rows:
            out.append(
                f"<tr><td class='col-day'><b>{day}</b></td><td><b>{theme}</b></td><td>{acts}</td><td>{sets}</td><td class='col-chk'>□</td><td class='col-song'></td></tr>"
            )
        return "".join(out)

    basic_sched_html = schedule_rows([
        ("週一", "下肢肌力日", "1. 椅子坐站、2. 扶椅踮腳尖、3. 扶椅側抬腿、5. 微蹲靜止", "各 2～3 組，每組 8～12 次（微蹲維持 15～30 秒），組間休 50 秒"),
        ("週二", "上肢與核心日", "6. 靠牆伏地挺身、7. W 字背肌收縮、8. 徒手肩推、10. 死蟲式", "各 2～3 組，每組 8～12 次（死蟲式左右各 6～8 次）"),
        ("週三", "動態恢復日", "輕鬆散步 20～30 分鐘（或跟練 6 分鐘暖身與緩和伸展）", "保持微喘但不費力，促進血液循環與關節滑液分泌"),
        ("週四", "臀腿與平衡日", "1. 椅子坐站、3. 扶椅側抬腿、4. 扶椅後抬腿、9. 鳥狗式（扶椅）", "各 2～3 組，單側動作左右各 8～12 次；鳥狗式左右各 6～8 次"),
        ("週五", "上背挺拔與核心日", "6. 靠牆伏地挺身、7. W 字背肌收縮、8. 徒手肩推、10. 死蟲式", "各 2～3 組，每組 8～12 次（W 字夾緊停 2 秒）"),
        ("週六", "全身輕循環日", "2. 扶椅踮腳尖 → 4. 扶椅後抬腿 → 5. 微蹲 → 7. W 字 → 9. 鳥狗式", "依序連續做完 5 個動作算 1 輪，共 2 輪，輪間休息 90 秒"),
        ("週日", "完全休息日", "喝足溫開水、補充優質蛋白質、充分睡眠與輕度伸展", "休息日也是肌肉合成與關節修復的關鍵日程"),
    ])

    adv_sched_html = schedule_rows([
        ("週一", "下肢強化日", "1. 徒手深蹲、2. 單腳踮腳尖、3. 後跨弓箭步、5. 單腳臀橋", "各 3 組，每組 10～15 次（單邊各 10～12 次），組間休 55 秒"),
        ("週二", "上肢與核心燃燒日", "6. 跪姿伏地挺身、7. 俯臥超人式、8. 椅緣撐體、9. 標準棒式", "各 3 組，每組 10～12 次（棒式靜態維持 30～45 秒）"),
        ("週三", "主動恢復日", "快走 30 分鐘或全身伸展放鬆", "促進下肢循環、加速代謝並舒緩緊繃肌群"),
        ("週四", "臀腿與動態平衡日", "1. 徒手深蹲、3. 後跨弓箭步、4. 側弓箭步、10. 慢速登山者", "各 3 組，後跨／側弓箭步每組 10～16 次（登山者共 20 次）"),
        ("週五", "上背線條與核心日", "6. 跪姿伏地挺身、7. 俯臥超人式、8. 椅緣撐體、9. 標準棒式", "各 3 組，每組 10～12 次（超人式夾緊停留 2 秒）"),
        ("週六", "全身循環挑戰日", "1. 徒手深蹲 → 4. 側弓箭步 → 5. 單腳臀橋 → 6. 跪姿挺身 → 10. 登山者", "連續做完 5 個動作為 1 輪，共 3 輪，輪間休息 90 秒"),
        ("週日", "完全休息日", "充分睡眠、伸展、補充優質蛋白質與水分", "讓肌肉纖維超量恢復，迎接下一週挑戰"),
    ])

    expert_sched_html = schedule_rows([
        ("週一", "高階下肢爆發與單腿日", "1. 保加利亞分腿蹲、2. 慢放單腳踮腳尖、3. 後跨提膝、5. 高架單腳臀橋", "各 3～4 組，單邊各 10～12 次（踮腳尖慢放 3 秒），休 60 秒"),
        ("週二", "高階上肢推拉與核心日", "6. 標準伏地挺身、7. 超人式 Y-T-W、8. 直腿椅緣撐體、9. 動態棒式抬腳", "各 3 組，每組 10～12 次；動態棒式左右交替共 16 次"),
        ("週三", "主動恢復與心肺日", "快走 30 分鐘 ＋ 全身 6 分鐘動態暖身／伸展", "高階強度高，保持輕快步行促進乳酸代謝與超量恢復"),
        ("週四", "高階臀腿與動態平衡日", "1. 保加利亞分腿蹲、3. 後跨提膝、4. 滑步側弓箭步、10. 交叉登山者", "各 3 組，單邊各 10 次；滑步側跨 16 次、交叉登山者共 20 次"),
        ("週五", "高階上背與抗旋核心日", "6. 標準伏地挺身、7. 超人式 Y-T-W、8. 直腿撐體、9. 動態棒式抬腳", "各 3 組，每組 10～12 次；動態棒式左右交替共 20 次"),
        ("週六", "高階全身循環巔峰挑戰日", "1. 保加利亞蹲 → 4. 滑步側跨 → 5. 高架臀橋 → 6. 標準挺身 → 10. 交叉登山", "連續做完 5 個高階動作為 1 輪，共 3 輪，輪間休息 90 秒"),
        ("週日", "完全休息日", "深層睡眠、伸展放鬆、補充優質蛋白質與水分", "完整恢復關節韌帶張力與肌力儲備"),
    ])

    prog_table_rows = "".join(
        f"<tr><td class='c-num'>{no}</td><td>{part}</td><td><span class='tag basic'>{b}</span></td><td><span class='tag adv'>{a}</span></td><td><span class='tag expert'>{e}</span></td><td>{joint}</td><td>{path}</td></tr>"
        for no, part, b, a, e, joint, path in progression_rows
    )

    return f"""<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
<meta charset="UTF-8"/>
<title>50+ 居家徒手肌力訓練手冊（基礎版+進階版+高階版）</title>
<style>
  @page {{
    size: A4 portrait;
    margin: 11mm 12mm 12mm 12mm;
  }}
  * {{ box-sizing: border-box; }}
  body {{
    margin: 0;
    padding: 0;
    font-family: "Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif;
    color: #242926;
    background: #FFFFFF;
    font-size: 9.4pt;
    line-height: 1.42;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }}
  .page {{
    page-break-after: always;
    break-after: page;
    background: #FAF7F0;
    border: 1.2px solid #E2DAC8;
    border-radius: 12px;
    padding: 11px 13px 10px 13px;
    min-height: 271mm;
    position: relative;
  }}
  .page:last-child {{
    page-break-after: auto;
    break-after: auto;
  }}
  .page-footer {{
    position: absolute;
    left: 14px;
    right: 14px;
    bottom: 7px;
    display: flex;
    justify-content: space-between;
    font-size: 7.8pt;
    color: #6B736E;
    border-top: 1px solid #E2DAC8;
    padding-top: 3px;
  }}
  .hero {{
    background: linear-gradient(135deg, #3D6B59 0%, #2B4D40 58%, #5A5475 100%);
    color: #FFFFFF;
    border-radius: 10px;
    padding: 12px 15px;
    margin-bottom: 8px;
  }}
  .hero-kicker {{
    display: inline-block;
    background: rgba(255,255,255,0.18);
    padding: 2px 8px;
    border-radius: 99px;
    font-size: 8pt;
    font-weight: 700;
    margin-bottom: 4px;
  }}
  .hero h1 {{
    margin: 0 0 4px 0;
    font-size: 16.5pt;
    line-height: 1.22;
    font-weight: 800;
  }}
  .hero p {{
    margin: 0;
    font-size: 9pt;
    opacity: 0.94;
  }}
  .tier-pills {{
    display: flex;
    gap: 6px;
    margin-top: 7px;
    flex-wrap: wrap;
  }}
  .pill {{
    padding: 2px 9px;
    border-radius: 99px;
    font-size: 8pt;
    font-weight: 700;
    color: #FFFFFF;
  }}
  .pill.b {{ background: #3D6B59; border: 1px solid rgba(255,255,255,0.35); }}
  .pill.a {{ background: #B85A3A; border: 1px solid rgba(255,255,255,0.35); }}
  .pill.e {{ background: #5A5475; border: 1px solid rgba(255,255,255,0.35); }}
  .sec-banner {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 7px 12px;
    border-radius: 9px;
    color: #FFFFFF;
    margin-bottom: 7px;
  }}
  .sec-banner.basic {{ background: #3D6B59; }}
  .sec-banner.adv {{ background: #B85A3A; }}
  .sec-banner.expert {{ background: #5A5475; }}
  .sec-banner h2 {{
    margin: 0;
    font-size: 12.5pt;
    font-weight: 800;
  }}
  .sec-banner span {{
    font-size: 8.2pt;
    font-weight: 700;
    background: rgba(255,255,255,0.18);
    padding: 2px 8px;
    border-radius: 99px;
  }}
  .intro-box {{
    background: #FFFFFF;
    border: 1px solid #E2DAC8;
    border-radius: 8px;
    padding: 7px 10px;
    margin-bottom: 7px;
    font-size: 8.6pt;
  }}
  .safety-grid {{
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 5px;
    margin-bottom: 8px;
  }}
  .safety-card {{
    background: #FFF6EC;
    border: 1px solid #E8B888;
    border-radius: 8px;
    padding: 6px 7px;
    font-size: 7.8pt;
  }}
  .safety-card b {{
    display: block;
    color: #943E22;
    font-size: 8.3pt;
    margin-bottom: 2px;
  }}
  h3.subhead {{
    margin: 6px 0 5px 0;
    font-size: 10.5pt;
    color: #242926;
    border-left: 4px solid #3D6B59;
    padding-left: 7px;
  }}
  .mini-grid {{
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    margin-bottom: 7px;
  }}
  .mini-card {{
    background: #FFFFFF;
    border: 1px solid #E2DAC8;
    border-radius: 8px;
    padding: 5px 6px;
  }}
  .mini-card .mini-img {{
    width: 100%;
    height: 112px;
    object-fit: contain;
    background: #FAF7F0;
    border-radius: 6px;
    border: 1px solid #EFE9DA;
    display: block;
    margin-bottom: 3px;
  }}
  .mini-title {{ font-size: 8.3pt; font-weight: 800; color: #242926; }}
  .mini-meta {{ font-size: 7.3pt; font-weight: 700; color: #3D6B59; margin-bottom: 0; }}

  .ex-item {{
    background: #FFFFFF;
    border: 1px solid #E2DAC8;
    border-left: 4px solid #3D6B59;
    border-radius: 8px;
    padding: 5.5px 9px;
    margin-bottom: 5.5px;
    break-inside: avoid;
  }}
  .ex-item.adv {{ border-left-color: #B85A3A; }}
  .ex-item.expert {{ border-left-color: #5A5475; }}
  .ex-head {{
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 2px;
  }}
  .ex-num {{
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 17px;
    height: 17px;
    border-radius: 50%;
    color: #FFFFFF;
    font-size: 8pt;
    font-weight: 800;
    flex-shrink: 0;
  }}
  .ex-num.basic {{ background: #3D6B59; }}
  .ex-num.adv {{ background: #B85A3A; }}
  .ex-num.expert {{ background: #5A5475; }}
  .ex-name {{ font-size: 9.4pt; font-weight: 800; color: #242926; flex: 1; }}
  .ex-name small {{ font-weight: 600; color: #555E58; font-size: 7.8pt; }}
  .part-tag {{
    font-size: 7.4pt;
    font-weight: 700;
    color: #3D6B59;
    background: #E3EEE8;
    padding: 1.5px 6px;
    border-radius: 99px;
    white-space: nowrap;
  }}
  .upgrade-tag {{
    font-size: 7.4pt;
    font-weight: 700;
    color: #7C3419;
    background: #F7E5DE;
    padding: 1.5px 6px;
    border-radius: 99px;
    white-space: nowrap;
  }}
  .ex-item.expert .upgrade-tag {{
    color: #46405D;
    background: #ECEAF4;
  }}
  .ex-body {{ margin: 0 0 2px 0; font-size: 8.2pt; color: #242926; line-height: 1.36; }}
  .ex-cues {{ font-size: 7.7pt; color: #555E58; }}
  .ex-cues b {{ color: #27493C; }}
  .ex-item.adv .ex-cues b {{ color: #943E22; }}
  .ex-item.expert .ex-cues b {{ color: #46405D; }}
  .ex-cues .sep {{ color: #C5BDA9; margin: 0 3px; }}

  .fig-grid {{
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
  }}
  .fig-cell {{
    background: #FFFFFF;
    border: 1px solid #E2DAC8;
    border-radius: 9px;
    padding: 6px 8px;
    break-inside: avoid;
  }}
  .fig-label {{
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 9pt;
    font-weight: 800;
    margin-bottom: 4px;
    color: #242926;
  }}
  .fig-label small {{ font-weight: 600; color: #555E58; font-size: 7.6pt; }}
  .num-pill {{
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 17px;
    height: 17px;
    border-radius: 50%;
    color: #FFFFFF;
    font-size: 8pt;
    font-weight: 800;
  }}
  .num-pill.basic {{ background: #3D6B59; }}
  .num-pill.adv {{ background: #B85A3A; }}
  .num-pill.expert {{ background: #5A5475; }}
  .fig-img {{
    width: 100%;
    height: 122px;
    object-fit: contain;
    background: #FAF7F0;
    border-radius: 6px;
    border: 1px solid #EFE9DA;
    display: block;
  }}
  .fig-cell .vec-svg {{
    width: 100%;
    height: 122px;
    border-radius: 6px;
    border: 1px solid #EFE9DA;
    display: block;
  }}

  table.tbl {{
    width: 100%;
    border-collapse: collapse;
    background: #FFFFFF;
    border-radius: 8px;
    overflow: hidden;
    font-size: 8.1pt;
    margin-bottom: 8px;
  }}
  table.tbl th {{
    background: #3D6B59;
    color: #FFFFFF;
    text-align: left;
    padding: 6px 7px;
    font-weight: 700;
    border: 1px solid #D8CEBA;
  }}
  table.tbl.adv th {{ background: #B85A3A; }}
  table.tbl.expert th {{ background: #5A5475; }}
  table.tbl td {{
    padding: 5.8px 7px;
    border: 1px solid #E2DAC8;
    vertical-align: top;
    line-height: 1.38;
  }}
  table.tbl tr:nth-child(even) td {{ background: #FCFBF7; }}
  .col-day {{ width: 38px; text-align: center; }}
  .col-chk {{ width: 34px; text-align: center; font-size: 10pt; }}
  .col-song {{ width: 92px; }}
  .c-num {{ width: 26px; text-align: center; font-weight: 800; }}
  .tag {{
    display: inline-block;
    padding: 1.5px 6px;
    border-radius: 6px;
    font-size: 7.6pt;
    font-weight: 700;
  }}
  .tag.basic {{ background: #E3EEE8; color: #27493C; }}
  .tag.adv {{ background: #F7E5DE; color: #943E22; }}
  .tag.expert {{ background: #ECEAF4; color: #46405D; }}

  .tip-panel {{
    background: #FFFFFF;
    border: 1px solid #E2DAC8;
    border-radius: 9px;
    padding: 9px 11px;
    font-size: 8.4pt;
    margin-bottom: 8px;
  }}
  .tip-panel h4 {{ margin: 0 0 5px 0; font-size: 9.8pt; color: #3D6B59; }}
  .tip-panel ul {{ margin: 0; padding-left: 16px; }}
  .tip-panel li {{ margin-bottom: 3.5px; }}

  .two-col {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }}
  .music-tbl td, .music-tbl th {{ padding: 4px 7px; font-size: 7.8pt; }}
</style>
</head>
<body>

<!-- ==================== PAGE 1 ==================== -->
<section class="page">
  <div class="hero">
    <span class="hero-kicker">居家徒手肌力完整三階全書 ｜ 零器械・護關節・App 同步對照版</span>
    <h1>50+ 居家徒手肌力訓練手冊（基礎版＋進階版＋高階版）</h1>
    <p>完整收錄三大階段 30 項動作解析、高清圖解、6 項暖身／緩和伸展、三階一週循環課表、關節降階對照與內建 6 首專屬配樂指南</p>
    <div class="tier-pills">
      <span class="pill b">第一階段：基礎穩健版（10 項・扶椅靠牆入門）</span>
      <span class="pill a">第二階段：進階加強版（10 項・單邊與核心強化）</span>
      <span class="pill e">第三階段：高階挑戰版（10 項・單腿平衡與複合肌力）</span>
    </div>
  </div>

  <h3 class="subhead">運動前安全黃金 5 原則</h3>
  <div class="safety-grid">
    <div class="safety-card"><b>1. 穩固止滑環境</b>扶椅動作務必使用無輪實木／重椅並靠牆防滑，赤腳踩瑜珈墊或穿防滑運動鞋。</div>
    <div class="safety-card"><b>2. 自然呼吸不憋氣</b>發力推起時吐氣、放鬆回放時吸氣，全程保持微呼吸避免血壓驟升。</div>
    <div class="safety-card"><b>3. 膝蓋對準腳尖</b>下蹲、弓箭步時膝蓋順著第二腳趾方向移動，切勿向內夾緊扭轉。</div>
    <div class="safety-card"><b>4. 不痛才進階</b>關節出現刺痛立即停止或退回前一階段對應動作，肌肉微痠緊則屬正常。</div>
    <div class="safety-card"><b>5. 休息即成長</b>每週規律動 2 次以上就很棒！週三主動恢復、週日修復讓肌纖維變強壯。</div>
  </div>

  <h3 class="subhead">每次訓練前後必做：6 項標準暖身暖機與緩和伸展（約 5 分鐘）</h3>
  <div class="mini-grid">{warmup_cards}</div>

  <h3 class="subhead">App 內建 6 首 50+ 專屬運動音樂（可直接在手機背景伴奏）</h3>
  <table class="tbl music-tbl">
    <thead><tr><th>曲目名稱</th><th>節奏感</th><th>建議搭配訓練情境</th></tr></thead>
    <tbody>{builtin_music_rows}</tbody>
  </table>
  <div class="page-footer"><span>50+ 居家徒手肌力訓練手冊（基礎版＋進階版＋高階版）</span><span>第 1 頁 / 共 12 頁</span></div>
</section>

<!-- ==================== PAGE 2 ==================== -->
<section class="page">
  <div class="sec-banner basic">
    <h2>第一部分：基礎穩健版 10 項居家徒手肌力動作</h2>
    <span>建議每組 8～12 次（或維持 15～30 秒）× 2～3 組</span>
  </div>
  <div class="intro-box">
    專為初次重拾肌力或想打穩關節基礎的 50+ 族群設計：全程只需一張穩固椅子、一面平整牆壁與一張瑜珈墊。建議前兩週開啟 App「新手兩週適應模式（2 組 × 8 次）」，先求姿勢正確、呼吸順暢且關節完全無不適。
  </div>
  {basic_list_html}
  <div class="page-footer"><span>第一部分：基礎穩健版動作詳解</span><span>第 2 頁 / 共 12 頁</span></div>
</section>

<!-- ==================== PAGE 3 ==================== -->
<section class="page">
  <div class="sec-banner basic">
    <h2>圖一：50+ 居家徒手肌力（基礎穩健版）10 動作標準姿勢圖解</h2>
    <span>對照 App 動作圖鑑可 250% 放大與動態慢動作檢視</span>
  </div>
  <div class="fig-grid">{basic_grid}</div>
  <div class="page-footer"><span>圖一：基礎穩健版標準姿勢圖解（basic_01～10）</span><span>第 3 頁 / 共 12 頁</span></div>
</section>

<!-- ==================== PAGE 4 ==================== -->
<section class="page">
  <div class="sec-banner basic">
    <h2>基礎穩健版一週循環訓練課表（每日約 15～20 分鐘）</h2>
    <span>上下肢交錯 ＋ 核心穿插 ＋ 動態恢復</span>
  </div>
  <div class="intro-box">
    為讓 50+ 族群的肌肉與韌帶有充足修復時間，課表採用「下肢 → 上肢核心 → 散步恢復 → 臀腿平衡 → 上背核心 → 輕循環 → 完全休息」的節奏，避免同一肌群連日疲勞。
  </div>
  <table class="tbl">
    <thead>
      <tr><th>星期</th><th>訓練主題</th><th>安排動作</th><th>建議組數與次數</th><th>打卡</th><th>搭配運動歌曲</th></tr>
    </thead>
    <tbody>{basic_sched_html}</tbody>
  </table>

  <div class="two-col">
    <div class="tip-panel">
      <h4>⏱️ 時間有限：10 分鐘快速版</h4>
      <ul>
        <li>在 App 首頁開啟「10 分鐘快速版」，系統自動將當天主訓練動作轉為 <b>連續 2 輪循環法</b>。</li>
        <li>組間休息縮短為 15 秒、每輪間休息 60 秒，10 分鐘內一樣練到全身大肌群。</li>
        <li>零碎時間也可把課表拆成「上午做 2 個動作、下午做 2 個動作」。</li>
      </ul>
    </div>
    <div class="tip-panel">
      <h4>🌱 基礎版何時可嘗試升級「進階加強版」？</h4>
      <ul>
        <li>連續 <b>4 週以上</b> 每週完成至少 2 次基礎版，動作全程穩定不晃動。</li>
        <li>做滿 3 組 × 12 次時體感覺得「很輕鬆」或「剛剛好」，且近 14 天無關節不適。</li>
        <li><b>漸進秘訣</b>：無需一口氣全部切換，可先在 App 首頁對個別動作點擊「升級…」。</li>
      </ul>
    </div>
  </div>
  <div class="tip-panel">
    <h4>🔔 語音教練與暖身／緩和節拍輔助</h4>
    <ul>
      <li>在 App 跟練播放器中啟用「語音」與「節拍」（亮起深鼠尾草綠即為開啟），暖身踏步、伸展呼吸與主訓練每一次推起／下放皆有溫和節拍提示，不用一直低頭看手機。</li>
    </ul>
  </div>
  <div class="page-footer"><span>基礎穩健版一週循環課表與微調建議</span><span>第 4 頁 / 共 12 頁</span></div>
</section>

<!-- ==================== PAGE 5 ==================== -->
<section class="page">
  <div class="sec-banner adv">
    <h2>第二部分：進階加強版 10 項居家徒手肌力動作</h2>
    <span>建議每組 10～15 次（靜態 30～45 秒）× 3 組</span>
  </div>
  <div class="intro-box">
    同樣不需購買啞鈴或彈力帶（僅需穩固椅子與瑜珈墊），透過「雙腳變單腳、扶牆變撐地、靜態變動態」提高自身體重負荷，顯著強化骨密度、肌耐力與防跌動態平衡。建議組間休息 45～60 秒。
  </div>
  {adv_list_html}
  <div class="page-footer"><span>第二部分：進階加強版動作詳解</span><span>第 5 頁 / 共 12 頁</span></div>
</section>

<!-- ==================== PAGE 6 ==================== -->
<section class="page">
  <div class="sec-banner adv">
    <h2>圖二：50+ 居家徒手肌力（進階加強版）10 動作標準姿勢圖解</h2>
    <span>每個動作皆可於 App 內單鍵降階保護</span>
  </div>
  <div class="fig-grid">{adv_grid}</div>
  <div class="page-footer"><span>圖二：進階加強版標準姿勢圖解（adv_01～10）</span><span>第 6 頁 / 共 12 頁</span></div>
</section>

<!-- ==================== PAGE 7 ==================== -->
<section class="page">
  <div class="sec-banner adv">
    <h2>進階加強版一週循環訓練課表（每日約 20～25 分鐘）</h2>
    <span>單邊穩定 ＋ 動態平衡 ＋ 全身循環燃脂</span>
  </div>
  <table class="tbl adv">
    <thead>
      <tr><th>星期</th><th>訓練主題</th><th>安排動作</th><th>建議組數與次數</th><th>打卡</th><th>搭配運動歌曲</th></tr>
    </thead>
    <tbody>{adv_sched_html}</tbody>
  </table>

  <div class="two-col">
    <div class="tip-panel" style="border-color:#E8B888; background:#FFF6EC;">
      <h4 style="color:#943E22;">🛡️ 進階訓練「關節不適主動保護」原則</h4>
      <ul>
        <li><b>膝蓋微痠</b>：後跨／側弓箭步減小下蹲深度，或一鍵切換回「微蹲靜止／扶椅側抬腿」。</li>
        <li><b>手腕痠緊</b>：跪姿伏地挺身、慢速登山者可手握拳撐墊或改做「靠牆伏地挺身／死蟲式」。</li>
        <li><b>腰背緊繃</b>：標準棒式或單腳臀橋切忌塌腰，App 會根據您近 14 天紀錄自動主動提醒降階。</li>
      </ul>
    </div>
    <div class="tip-panel">
      <h4 style="color:#B85A3A;">🚀 邁向「高階挑戰版」的準備指標</h4>
      <ul>
        <li>標準棒式能平穩維持 <b>45 秒以上</b> 且呼吸自然、下背完全無痠痛。</li>
        <li>單腳踮腳尖、後跨與側弓箭步下蹲不需頻繁扶牆就能維持單腳平衡。</li>
        <li>跪姿伏地挺身能手肘夾緊穩定完成 3 組 × 12 下，即可挑戰高階動作！</li>
      </ul>
    </div>
  </div>
  <div class="page-footer"><span>進階加強版一週循環課表與關節安全指引</span><span>第 7 頁 / 共 12 頁</span></div>
</section>

<!-- ==================== PAGE 8 ==================== -->
<section class="page">
  <div class="sec-banner expert">
    <h2>第三部分：高階挑戰版 10 項居家徒手肌力動作</h2>
    <span>建議每組 10～15 次（單邊各 10～12 次）× 3～4 組</span>
  </div>
  <div class="intro-box">
    高階挑戰版結合單腿爆發控制、離心慢放張力、Y-T-W 複合背肌、直腿撐體與抗旋轉動態核心，適合已穩固掌握進階版的熟練學員全面提升肌耐力、肌腱韌性與敏捷防跌反應。
  </div>
  {expert_list_html}
  <div class="page-footer"><span>第三部分：高階挑戰版動作詳解</span><span>第 8 頁 / 共 12 頁</span></div>
</section>

<!-- ==================== PAGE 9 ==================== -->
<section class="page">
  <div class="sec-banner expert">
    <h2>圖三：50+ 居家徒手肌力（高階挑戰版）10 動作標準姿勢圖解</h2>
    <span>對照 App 動作圖鑑可 250% 放大與動態慢動作檢視</span>
  </div>
  <div class="fig-grid">{expert_grid}</div>
  <div class="page-footer"><span>圖三：高階挑戰版標準姿勢圖解（expert_01～10）</span><span>第 9 頁 / 共 12 頁</span></div>
</section>

<!-- ==================== PAGE 10 ==================== -->
<section class="page">
  <div class="sec-banner expert">
    <h2>高階挑戰版一週循環訓練課表（每日約 25～30 分鐘）</h2>
    <span>單腿爆發 ＋ 複合推拉 ＋ 抗旋轉核心巔峰</span>
  </div>
  <table class="tbl expert">
    <thead>
      <tr><th>星期</th><th>訓練主題</th><th>安排動作</th><th>建議組數與次數</th><th>打卡</th><th>搭配運動歌曲</th></tr>
    </thead>
    <tbody>{expert_sched_html}</tbody>
  </table>

  <div class="two-col">
    <div class="tip-panel">
      <h4 style="color:#5A5475;">⚡ 高階動作四大關鍵細節</h4>
      <ul>
        <li><b>離心慢放品質</b>：慢放單腳踮腳尖下放需數足 3 秒、保加利亞蹲下放穩定不自由落體，最能滋養肌腱彈性。</li>
        <li><b>椅子防滑檢查</b>：保加利亞分腿蹲、高架單腳臀橋與直腿撐體皆須把椅子確實頂緊牆面。</li>
        <li><b>週三絕不省略</b>：高階肌纖維微損傷較高，週三快走 30 分鐘與週日充分睡眠蛋白質是進步推手。</li>
        <li><b>身體隨時降階權</b>：睡眠不足或疲勞日，可隨時在個別動作卡切回「進階版」維持動作安全。</li>
      </ul>
    </div>
    <div class="tip-panel">
      <h4 style="color:#5A5475;">📈 建議週期安排（4 週波浪進階法）</h4>
      <ul>
        <li><b>第 1 週（適應期）</b>：各動作做 3 組低標次數，專注動作控制與呼吸。</li>
        <li><b>第 2～3 週（累積期）</b>：穩步推升至建議組數與高標次數，停留 1～2 秒頂點收縮。</li>
        <li><b>第 4 週（減量恢復週）</b>：減回 2 組或切換進階版，讓關節與神經系統完全恢復後再展開新循環。</li>
      </ul>
    </div>
  </div>
  <div class="page-footer"><span>高階挑戰版一週循環課表與週期化建議</span><span>第 10 頁 / 共 12 頁</span></div>
</section>

<!-- ==================== PAGE 11 ==================== -->
<section class="page">
  <div class="sec-banner basic">
    <h2>附錄一：三階段 30 項動作升降階對照與關節保護地圖</h2>
    <span>同部位一鍵升級與安全保護降階路線</span>
  </div>
  <div class="intro-box">
    本表忠實對齊 App 內部三向關聯資料模型（<code>catalog.rs</code>）：任一動作在覺得輕鬆時可向右側升級挑戰，若當日感到關節緊繃或刺痛則立即向左側退回對應保護動作。
  </div>
  <table class="tbl">
    <thead>
      <tr><th>#</th><th>部位</th><th>基礎穩健版</th><th>進階加強版</th><th>高階挑戰版</th><th>主要關節負荷</th><th>漸進難度脈絡</th></tr>
    </thead>
    <tbody>{prog_table_rows}</tbody>
  </table>
  <div class="tip-panel" style="background:#FFF6EC; border-color:#E8B888;">
    <h4 style="color:#943E22;">💡 給物理治療師與家庭照顧者的混搭建議</h4>
    <ul>
      <li>50+ 學員常出現「下肢有力但上肢偏弱」或「某一側膝蓋曾經受傷」的差異，完全不需整週死板套用同一難度！可在 App「今日課表」中為高階課程裡的單一高負荷動作（例如標準伏地挺身）單獨改回「跪姿伏地挺身」，達成真正個人化的零傷害肌力訓練。</li>
    </ul>
  </div>
  <div class="page-footer"><span>附錄一：三階段升降階對照與關節保護地圖</span><span>第 11 頁 / 共 12 頁</span></div>
</section>

<!-- ==================== PAGE 12 ==================== -->
<section class="page">
  <div class="sec-banner adv">
    <h2>附錄二：每週運動與金曲手寫打卡表 ＆ App 數位陪伴指南</h2>
    <span>可列印貼於冰箱／客廳隨時紀錄</span>
  </div>

  <table class="tbl adv">
    <thead>
      <tr><th>週次／日期</th><th>週一</th><th>週二</th><th>週三(走)</th><th>週四</th><th>週五</th><th>週六(循)</th><th>週日(休)</th><th>本週心情與搭配金曲</th></tr>
    </thead>
    <tbody>
      <tr><td><b>第 1 週</b><br/><small>__/__ ～ __/__</small></td><td style="height:34px;">□ 基 □ 進 □ 高</td><td>□ 基 □ 進 □ 高</td><td>□ 20分 □ 30分</td><td>□ 基 □ 進 □ 高</td><td>□ 基 □ 進 □ 高</td><td>□ 2輪 □ 3輪</td><td>□ 水 □ 蛋 □ 睡</td><td></td></tr>
      <tr><td><b>第 2 週</b><br/><small>__/__ ～ __/__</small></td><td style="height:34px;">□ 基 □ 進 □ 高</td><td>□ 基 □ 進 □ 高</td><td>□ 20分 □ 30分</td><td>□ 基 □ 進 □ 高</td><td>□ 基 □ 進 □ 高</td><td>□ 2輪 □ 3輪</td><td>□ 水 □ 蛋 □ 睡</td><td></td></tr>
      <tr><td><b>第 3 週</b><br/><small>__/__ ～ __/__</small></td><td style="height:34px;">□ 基 □ 進 □ 高</td><td>□ 基 □ 進 □ 高</td><td>□ 20分 □ 30分</td><td>□ 基 □ 進 □ 高</td><td>□ 基 □ 進 □ 高</td><td>□ 2輪 □ 3輪</td><td>□ 水 □ 蛋 □ 睡</td><td></td></tr>
      <tr><td><b>第 4 週</b><br/><small>__/__ ～ __/__</small></td><td style="height:34px;">□ 基 □ 進 □ 高</td><td>□ 基 □ 進 □ 高</td><td>□ 20分 □ 30分</td><td>□ 基 □ 進 □ 高</td><td>□ 基 □ 進 □ 高</td><td>□ 2輪 □ 3輪</td><td>□ 水 □ 蛋 □ 睡</td><td></td></tr>
    </tbody>
  </table>

  <div class="two-col">
    <div class="tip-panel">
      <h4>📱 使用同名 App（Android / PWA）強化日常陪伴</h4>
      <ul>
        <li><b>36 種 60fps 精細動態示範</b>：單邊換邊自動鏡像、左右交替提醒、動作圖鑑支援 <b>100%～250% 放大與 0.5x 慢動作</b>，清楚看懂每個動作細節。</li>
        <li><b>四國語言語音教練＋柔和節拍</b>：支援繁體中文、English、日本語與简体中文；暖身與緩和階段亦具備柔和節拍引導，語音與節拍鈕皆採高對比綠底提示。</li>
        <li><b>內建 6 首專屬音樂＋本機選曲</b>：首頁下拉選單一鍵播放內建音樂或手機 MP3。</li>
      </ul>
    </div>
    <div class="tip-panel">
      <h4>🎁 LINE 家族打卡圖卡與離線換機保護</h4>
      <ul>
        <li><b>溫馨打卡圖卡</b>：每次完訓可一鍵繪製 1080×1350 紀念明信片，直接透過 LINE 分享給子女與老友，收穫滿滿讚美與鼓勵！</li>
        <li><b>100% 本機隱私不傳雲端</b>：所有日記、關節紀錄存在自己手機裡；至「個人設定」隨時可匯出 JSON 備份檔存到 LINE Keep 或雲端硬碟安心換機。</li>
        <li><b>官方專案網站</b>：GitHub <code>jrh2025/50plus-strength</code></li>
      </ul>
    </div>
  </div>
  <div class="page-footer"><span>附錄二：4 週手寫打卡表與數位 App 使用提示</span><span>第 12 頁 / 共 12 頁</span></div>
</section>
</body>
</html>"""


def main() -> None:
    if not EDGE_EXE.exists():
        raise FileNotFoundError(f"找不到 Edge 瀏覽器執行檔: {EDGE_EXE}")

    html_text = build_html()
    with tempfile.TemporaryDirectory() as tmpdir:
        html_path = Path(tmpdir) / "handbook_full.html"
        html_path.write_text(html_text, encoding="utf-8")

        cmd = [
            str(EDGE_EXE),
            "--headless",
            "--disable-gpu",
            "--no-pdf-header-footer",
            "--print-to-pdf=" + str(OUT_PDF),
            html_path.as_uri(),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if res.returncode != 0 or not OUT_PDF.exists():
            raise RuntimeError(f"Edge PDF 生成失敗 ({res.returncode}): {res.stderr}")

    doc = pymupdf.open(OUT_PDF)
    print(f"Generated: {OUT_PDF.name} | Pages: {len(doc)} | Size: {OUT_PDF.stat().st_size} bytes")


if __name__ == "__main__":
    main()
