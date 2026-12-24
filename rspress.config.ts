import { defineConfig } from 'rspress/config'

const siteConfigOptions = {
  root: 'docs',
  title: 'ToolZen 插件开发',
  description: 'ToolZen Electron 插件开发者文档',
  lang: 'zh-CN',
  icon: '/favicon.png',
  themeConfig: {
    socialLinks: [],
    nav: [
      { text: '1. 下载插件模板', link: '/example' },
      { text: '2. 开发', link: '/getting-started' },
      { text: '3. 选择插件', link: '/select-plugin' },
      { text: '4. 调试', link: '/debugging' },
      { text: '5. 构建插件包', link: '/build-plugin' },
      { text: '6. 提交到 GitHub 发布', link: '/release' },
      { text: 'API 参考', link: '/api/plugin-api' }
    ],
    sidebar: {
      '/': [
        {
          text: '开发流程',
          items: [
            { text: '1. 下载插件模板', link: '/example' },
            { text: '2. 开发', link: '/getting-started' },
            { text: '3. 选择插件', link: '/select-plugin' },
            { text: '4. 调试', link: '/debugging' },
            { text: '5. 构建插件包', link: '/build-plugin' },
            { text: '6. 提交到 GitHub 发布', link: '/release' }
          ]
        },
        {
          text: '规范与兼容',
          items: [
            { text: 'manifest.json 字段', link: '/manifest' },
            { text: '权限与能力矩阵', link: '/permissions' },
            { text: '版本与兼容性', link: '/compatibility' },
            { text: '运行模型与目录结构', link: '/runtime' },
            { text: '规范参考', link: '/reference' }
          ]
        },
        {
          text: 'API 参考',
          items: [
            { text: 'API 总览', link: '/api/plugin-api' },
            { text: '事件', link: '/api/events' },
            { text: '窗口', link: '/api/window' },
            { text: '快捷键', link: '/api/shortcut' },
            { text: '复制', link: '/api/copy' },
            { text: '文件', link: '/api/file' },
            { text: '网络', link: '/api/network' },
            { text: '输入', link: '/api/input' },
            { text: '模拟操作', link: '/api/simulate' },
            { text: '系统', link: '/api/system' },
            { text: '屏幕', link: '/api/screen' },
            { text: '用户', link: '/api/user' },
            { text: '数据存储', link: '/api/db' },
            { text: '动态指令', link: '/api/features' },
            { text: '搜索框集成', link: '/api/search' },
            { text: '定时任务', link: '/api/schedule' },
            { text: 'AI 能力（平台已停用）', link: '/api/ai' },
            { text: '类型与契约', link: '/api/contracts' },
            { text: 'TypeScript 类型', link: '/api/types' }
          ]
        }
      ]
    },
    footer: {
      message: 'ToolZen 插件开发文档'
    }
  }
}
// Rspress 站点配置选项。

const siteConfig = defineConfig(siteConfigOptions)
// Rspress 最终配置对象。

export default siteConfig
