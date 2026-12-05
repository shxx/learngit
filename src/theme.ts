import type { ThemeConfig } from 'antd';

/**
 * Ant Design 全局主题 token（与 src/styles/global.css 的 :root 设计 token 同值）。
 * 一次集中配置，登录页及后续页面全部沿用，避免色值漂移。
 */
export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: '#2563EB',
    colorInfo: '#2563EB',
    colorLink: '#2563EB',
    colorError: '#DC2626',
    colorSuccess: '#16A34A',
    colorWarning: '#D97706',
    colorText: '#0F172A',
    colorTextSecondary: '#475569',
    colorTextTertiary: '#94A3B8',
    colorTextQuaternary: '#94A3B8',
    colorBorder: '#CBD5E1',
    colorBorderSecondary: '#CBD5E1',
    colorBgLayout: '#F8FAFC',
    borderRadius: 10,
    controlHeight: 44,
    fontSize: 14,
    fontFamily:
      "-apple-system, 'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', sans-serif",
  },
  components: {
    Input: {
      activeBorderColor: '#2563EB',
      hoverBorderColor: '#2563EB',
      activeShadow: '0 0 0 3px rgba(37, 99, 235, 0.14)',
      errorActiveShadow: '0 0 0 3px rgba(220, 38, 38, 0.12)',
      paddingInline: 14,
      colorBgContainerDisabled: '#F8FAFC',
      colorTextDisabled: '#94A3B8',
    },
    Button: {
      primaryShadow: 'none',
      defaultShadow: 'none',
      fontWeight: 600,
      fontSize: 15,
    },
  },
};
