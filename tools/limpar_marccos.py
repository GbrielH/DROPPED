"""Limpa a imagem principal das artes do Marccos Designer:
apaga o selo do canto superior esquerdo, corta a faixa de ícones de baixo
e enquadra só as camisas num quadrado."""
import sys, numpy as np, cv2
from PIL import Image

BADGE = np.array([(0, 0), (0.396, 0), (0.123, 0.208), (0, 0.141)])
BAND_TOP = 0.90
WORK = 1400
OUT = 800

def load(path):
    im = cv2.imread(path, cv2.IMREAD_COLOR)
    if im is None:
        im = cv2.cvtColor(np.array(Image.open(path).convert('RGB')), cv2.COLOR_RGB2BGR)
    return im

def badge_ok(im):
    """confere se o selo está mesmo onde esperamos (pixels escuros dentro do polígono)."""
    H, W = im.shape[:2]
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [(BADGE * [W, H]).astype(np.int32)], 1)
    m = cv2.erode(m, np.ones((9, 9), np.uint8))
    inside = im[m > 0].max(axis=1)
    return float((inside < 70).mean())

def clean(src, dst):
    im = load(src)
    H, W = im.shape[:2]
    k = WORK / max(H, W)
    if k < 1: im = cv2.resize(im, (round(W * k), round(H * k)), interpolation=cv2.INTER_AREA)
    H, W = im.shape[:2]
    score = badge_ok(im)
    mask = np.zeros((H, W), np.uint8)
    cv2.fillPoly(mask, [(BADGE * [W, H]).astype(np.int32)], 255)
    mask = cv2.dilate(mask, np.ones((int(W * 0.012) | 1,) * 2, np.uint8))
    # o que estiver dentro do selo vira fundo: preenche a partir da borda do selo
    small = cv2.resize(im, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    msmall = cv2.resize(mask, (W // 4, H // 4), interpolation=cv2.INTER_NEAREST)
    fill = cv2.inpaint(small, msmall, 6, cv2.INPAINT_TELEA)
    fill = cv2.GaussianBlur(cv2.resize(fill, (W, H), interpolation=cv2.INTER_CUBIC), (0, 0), W * 0.004)
    soft = cv2.GaussianBlur(mask, (0, 0), W * 0.003).astype(np.float32)[..., None] / 255
    im = (im * (1 - soft) + fill * soft).astype(np.uint8)
    # corta a faixa de baixo
    im = im[: int(H * BAND_TOP)]
    H = im.shape[0]
    # caixa das camisas: onde a imagem tem bordas fortes
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
    g = cv2.GaussianBlur(g, (0, 0), 1.5)
    mag = cv2.magnitude(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1))
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    edges = (mag > 40) | (hsv[..., 1] > 60) | (hsv[..., 2] < 150)
    edges[:4] = edges[-4:] = False; edges[:, :4] = edges[:, -4:] = False
    edges = cv2.morphologyEx(edges.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    ys, xs = np.nonzero(edges)
    # ignora pontinhos soltos: usa percentis
    x0, x1 = np.percentile(xs, [0.2, 99.8]); y0, y1 = np.percentile(ys, [0.2, 99.8])
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    side = max(x1 - x0, y1 - y0) * 1.07
    l, t = int(round(cx - side / 2)), int(round(cy - side / 2)); s = int(round(side))
    pad = max(0, -l, -t, l + s - im.shape[1], t + s - im.shape[0])
    if pad:
        im = cv2.copyMakeBorder(im, pad, pad, pad, pad, cv2.BORDER_REPLICATE)
        l += pad; t += pad
    crop = im[t:t + s, l:l + s]
    crop = cv2.resize(crop, (OUT, OUT), interpolation=cv2.INTER_AREA)
    Image.fromarray(cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)).save(dst, 'WEBP', quality=82, method=6)
    return score, pad / max(H, W)

if __name__ == '__main__':
    for a in sys.argv[1:]:
        src, dst = a.split('=')
        print(src, *[round(x, 3) for x in clean(src, dst)])


# ---------------------------------------------------------------------------
# Selo "@marccosdesigner" (etiqueta branca com o @ dele) estampado no meio de algumas artes.
# Apagar deixa a arte borrada, então essas artes ficam fora do catálogo.
SELO = None
SELO_LIMITE = 0.765      # a partir daqui é selo (conferido à mão em 2026-12)

def tem_selo(path):
    """Procura a etiqueta "@marccosdesigner" em vários ângulos e tamanhos. Devolve a nota (0 a 1)."""
    global SELO
    if SELO is None:
        from pathlib import Path
        SELO = cv2.imread(str(Path(__file__).with_name('dados') / 'selo-marccos.png'), cv2.IMREAD_GRAYSCALE)
    g = cv2.cvtColor(load(path), cv2.COLOR_BGR2GRAY)
    h, w = g.shape
    best = -1.0
    for ang in np.arange(-27, 27.1, 1.5):
        rot = cv2.warpAffine(g, cv2.getRotationMatrix2D((w / 2, h / 2), ang, 1.0), (w, h),
                             flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        for esc in np.geomspace(0.6, 1.5, 14):
            t = cv2.resize(SELO, None, fx=esc, fy=esc, interpolation=cv2.INTER_AREA)
            best = max(best, float(cv2.minMaxLoc(cv2.matchTemplate(rot, t, cv2.TM_CCOEFF_NORMED))[1]))
    return best
