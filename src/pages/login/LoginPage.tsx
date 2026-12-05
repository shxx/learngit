import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { InputRef } from 'antd';
import { App, Button, Checkbox, Input } from 'antd';
import {
  CheckCircleOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  LockOutlined,
  UserOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { getRememberedAccount, mockLogin, saveRememberedAccount } from '../../services/auth';
import './login.css';

type FieldErrors = { account?: string; password?: string };

const BRAND_POINTS = [
  { title: '交接班台账', desc: '班次事务逐项交接，责任到人' },
  { title: '钥匙与物资借还', desc: '全程留痕，去向随时可查' },
  { title: '现金与事件记录', desc: '异常即时上报，处理全程闭环' },
];

export default function LoginPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  // 已记住的账号回填；「记住账号」默认勾选
  const [account, setAccount] = useState(() => getRememberedAccount());
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const accountRef = useRef<InputRef>(null);
  const passwordRef = useRef<InputRef>(null);

  // 进入页面默认聚焦账号框
  useEffect(() => {
    accountRef.current?.focus();
  }, []);

  const validateAccount = (v: string) => (v.trim() ? undefined : '请输入账号');
  const validatePassword = (v: string) => (v ? undefined : '请输入密码');

  const handleAccountChange = (e: ChangeEvent<HTMLInputElement>) => {
    setAccount(e.target.value);
    // 重新输入即时清除该字段错误
    setErrors((prev) => (prev.account ? { ...prev, account: undefined } : prev));
  };

  const handlePasswordChange = (e: ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    setErrors((prev) => (prev.password ? { ...prev, password: undefined } : prev));
  };

  // 失焦校验单字段
  const handleAccountBlur = () => setErrors((prev) => ({ ...prev, account: validateAccount(account) }));
  const handlePasswordBlur = () => setErrors((prev) => ({ ...prev, password: validatePassword(password) }));

  const handleForgot = () => {
    message.info('请联系系统管理员重置密码，或提交运维工单处理');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return; // 防重复提交兜底（加载期间按钮与字段均已禁用）
    // 点登录整表校验
    const next: FieldErrors = {
      account: validateAccount(account),
      password: validatePassword(password),
    };
    setErrors(next);
    if (next.account || next.password) {
      // 有错误时焦点回到第一个错误字段
      (next.account ? accountRef : passwordRef).current?.focus();
      return;
    }
    setLoading(true);
    try {
      const result = await mockLogin(account.trim(), password);
      saveRememberedAccount(remember ? account.trim() : null);
      navigate('/workbench', { state: result });
    } catch (err) {
      // 失败：toast 提示，保留输入内容不清空
      message.error(err instanceof Error ? err.message : '登录失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <aside className="brand-pane">
        <div className="brand-top">
          <span className="brand-logo">台</span>
          <div>
            <div className="brand-name">酒店门店台账管理系统</div>
            <div className="brand-name-en">HOTEL STORE LEDGER PLATFORM</div>
          </div>
        </div>
        <div className="brand-main">
          <div className="brand-eyebrow">LEDGER · 门店数字化运营</div>
          <h1 className="brand-slogan">
            让每一家门店
            <br />
            账清<span className="dot">·</span>事明<span className="dot">·</span>责
            <span className="accent">清</span>
          </h1>
          <p className="brand-desc">
            覆盖交接班、钥匙、现金、事件与物资的全过程记录，为门店运营留下可追溯的每一笔。
          </p>
          <ul className="brand-points">
            {BRAND_POINTS.map((p) => (
              <li key={p.title} className="brand-point">
                <CheckCircleOutlined className="brand-point-icon" />
                <div>
                  <div className="brand-point-title">{p.title}</div>
                  <div className="brand-point-desc">{p.desc}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="brand-footer">集团统一门店主数据 · 全过程记录平台</div>
      </aside>

      <main className="form-pane">
        {/* ≤480px 顶部 88px 渐变品牌横幅，替代左侧品牌区 */}
        <div className="mobile-banner">
          <span className="brand-logo">台</span>
          <div>
            <div className="brand-name">酒店门店台账管理系统</div>
            <div className="brand-name-en">HOTEL STORE LEDGER PLATFORM</div>
          </div>
        </div>

        <div className="mini-brand">
          <span className="mini-brand-logo">台</span>
          <span className="mini-brand-name">门店台账管理系统</span>
        </div>

        <div className="login-body">
          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <h2 className="login-title">欢迎回来</h2>
            <p className="login-subtitle">请使用门店账号登录，开始今日的台账工作</p>

            <div className="login-field login-field-first">
              <label className="login-label" htmlFor="login-account">
                账号
              </label>
              <Input
                ref={accountRef}
                id="login-account"
                className="login-input"
                prefix={<UserOutlined className="login-prefix" />}
                placeholder="请输入工号 / 手机号"
                value={account}
                onChange={handleAccountChange}
                onBlur={handleAccountBlur}
                status={errors.account ? 'error' : undefined}
                disabled={loading}
                autoComplete="username"
                aria-invalid={!!errors.account}
                aria-describedby={errors.account ? 'login-account-error' : undefined}
              />
              {/* 24px 常驻错误占位，防止出错时布局跳动 */}
              <div id="login-account-error" className="login-error">
                {errors.account && (
                  <>
                    <WarningOutlined aria-hidden />
                    <span>{errors.account}</span>
                  </>
                )}
              </div>
            </div>

            <div className="login-field">
              <label className="login-label" htmlFor="login-password">
                密码
              </label>
              <Input.Password
                ref={passwordRef}
                id="login-password"
                className="login-input"
                prefix={<LockOutlined className="login-prefix" />}
                placeholder="请输入登录密码"
                value={password}
                onChange={handlePasswordChange}
                onBlur={handlePasswordBlur}
                status={errors.password ? 'error' : undefined}
                disabled={loading}
                autoComplete="current-password"
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'login-password-error' : undefined}
                iconRender={(visible) =>
                  visible ? <EyeOutlined className="login-eye" /> : <EyeInvisibleOutlined className="login-eye" />
                }
              />
              <div id="login-password-error" className="login-error">
                {errors.password && (
                  <>
                    <WarningOutlined aria-hidden />
                    <span>{errors.password}</span>
                  </>
                )}
              </div>
            </div>

            <div className="options-row">
              <Checkbox
                className="login-checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                disabled={loading}
              >
                记住账号
              </Checkbox>
              <button type="button" className="forgot-link" onClick={handleForgot}>
                忘记密码？
              </button>
            </div>

            <Button
              type="primary"
              htmlType="submit"
              className={`login-submit ${loading ? 'login-submit-loading' : ''}`}
              disabled={loading || !account.trim() || !password}
              aria-busy={loading}
            >
              {loading ? (
                <>
                  <span className="login-spinner" aria-hidden />
                  登录中…
                </>
              ) : (
                '登 录'
              )}
            </Button>

            <p className="agreement">
              登录即代表您已阅读并同意<u>《账号使用规范》</u>与<u>《数据保密协议》</u>。
            </p>
          </form>
        </div>

        <div className="login-footer">© 2026 酒店门店台账管理系统 · v1.0.0</div>
      </main>
    </div>
  );
}
