/**
 * 谱面字体预热（Bravura 乐符字形 + Academico 文本字形）。
 *
 * 背景：VexFlow 5 默认把字体寄存在 CDN（Font.HOST_URL = jsDelivr）并懒加载。
 * 首次冷访问时，iframe/页面刚开始渲染，字体还没下载完，VexFlow 已经用
 * measureText 测文本宽度——落到 fallback 字体上量出来的宽度是错的，于是
 * 谱号/调号占位宽度、noteStartX、Formatter 的 justifyWidth 全部偏差，
 * 表现为「第一次进曲谱库谱面错乱、退出再进一切正常」（第二次字体已缓存）。
 *
 * 修法：字体改为随站点本地打包（public/fonts/，与页面同域），并在任何
 * Renderer/Formatter 开始测量之前 await 字体就绪。所有谱面组件共用同一个
 * Promise，避免 N 个组件重复注册 FontFace。
 */
let ready: Promise<void> | null = null

/** 确保 Bravura / Academico 已进入 document.fonts，可安全开始度量文本 */
export function ensureScoreFonts(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      const { Font } = await import('vexflow')
      // 关闭 CDN 依赖：字体从站点自身的 public/fonts/ 取（BASE_URL 兼容 GitHub Pages 子路径）
      Font.HOST_URL = `${import.meta.env.BASE_URL}fonts/`
      await Promise.all([Font.load('Bravura'), Font.load('Academico')])
    })().catch((err) => {
      // 字体失败不阻断渲染：退回系统字体，排版精度下降但页面可用
      console.warn('[score] 谱面字体加载失败，排版可能不精确', err)
    })
  }
  return ready
}
