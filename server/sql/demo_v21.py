# -*- coding: utf-8 -*-
"""生成演示图 + 造演示数据（订单/购物车/封面），用于截图与答辩演示。"""
import io
import json
import os
import urllib.request
from PIL import Image, ImageDraw, ImageFont

BASE = "http://127.0.0.1:3000"
UP = r"E:\Qshuju\trace-system\server\uploads"
FONT = r"C:\Windows\Fonts\simhei.ttf"

# ---------- 1. 生成商品示意图 ----------
os.makedirs(UP, exist_ok=True)
items = [
    ("cover1.png", "有机小白菜", "漳州·南安基地", (34, 139, 84), (12, 60, 36)),
    ("cover2.png", "红心蜜柚", "漳州·平和基地", (230, 150, 60), (120, 70, 20)),
    ("cover3.png", "高山乌龙茶", "泉州·安溪基地", (60, 110, 160), (20, 45, 80)),
]
for fn, name, origin, c1, c2 in items:
    W = H = 800
    img = Image.new("RGB", (W, H), c1)
    d = ImageDraw.Draw(img)
    # 渐变
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(
            int(c1[0] * (1 - t) + c2[0] * t),
            int(c1[1] * (1 - t) + c2[1] * t),
            int(c1[2] * (1 - t) + c2[2] * t),
        ))
    f1 = ImageFont.truetype(FONT, 96)
    f2 = ImageFont.truetype(FONT, 44)
    tw = d.textlength(name, font=f1)
    d.text(((W - tw) / 2, 330), name, font=f1, fill=(255, 255, 255))
    tw2 = d.textlength(origin, font=f2)
    d.text(((W - tw2) / 2, 470), origin, font=f2, fill=(235, 245, 238))
    d.text((60, 700), "演示示意图 · 请替换为真实照片", font=ImageFont.truetype(FONT, 30),
           fill=(210, 225, 215))
    img.save(os.path.join(UP, fn), "PNG")
    print("生成图片:", fn)


def call(path, method="GET", body=None, token=None):
    req = urllib.request.Request(BASE + path, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    data = json.dumps(body).encode("utf-8") if body is not None else None
    with urllib.request.urlopen(req, data, timeout=15) as r:
        return json.loads(r.read().decode("utf-8"))


def login(u, p):
    return call("/api/auth/login", "POST", {"username": u, "password": p})["data"]


buyer = login("buyer1", "123456")
farmer = login("farmer1", "123456")
print("登录成功")

# ---------- 2. 造购物车 ----------
try:
    call("/api/cart", "POST", {"productId": 1, "quantity": 2}, buyer["token"])
    call("/api/cart", "POST", {"productId": 3, "quantity": 1}, buyer["token"])
    print("购物车已加入 2 种商品")
except Exception as e:
    print("购物车:", e)

# ---------- 3. 待付款订单 ----------
def order(items_, addr="福建省泉州市南安市美林街道 1 号"):
    return call("/api/orders", "POST", {
        "items": items_, "contact": "王小明", "phone": "13800000003",
        "address": addr, "remark": "请尽快发货",
    }, buyer["token"])["data"]["orderIds"]


ids1 = order([{"productId": 2, "quantity": 1}])
print("待付款订单:", ids1)

# ---------- 4. 已支付订单（供农户发货）----------
ids2 = order([{"productId": 1, "quantity": 2}])
call("/api/orders/%d/pay" % ids2[0], "POST", None, buyer["token"])
print("已支付订单:", ids2)

# ---------- 5. 已发货订单（供买家确认收货）----------
ids3 = order([{"productId": 3, "quantity": 1}])
call("/api/orders/%d/pay" % ids3[0], "POST", None, buyer["token"])
call("/api/orders/%d/ship" % ids3[0], "POST",
     {"company": "顺丰速运", "expressNo": "SF1234567890"}, farmer["token"])
print("已发货订单:", ids3)

print("\n完成")