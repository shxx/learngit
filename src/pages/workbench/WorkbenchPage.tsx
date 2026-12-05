import { useLocation } from 'react-router-dom';
import './workbench.css';

interface LoginState {
  name?: string;
  storeName?: string;
}

/** 工作台占位页：首版仅验证登录成功后的跳转闭环，正式页面由后续迭代交付 */
export default function WorkbenchPage() {
  const state = useLocation().state as LoginState | null;
  return (
    <div className="workbench-page">
      <header className="workbench-header">
        <span className="workbench-logo">台</span>
        <strong>门店台账管理系统 · 工作台</strong>
      </header>
      <main className="workbench-main">
        <h2>登录成功{state?.name ? `，${state.name}` : ''}</h2>
        <p>工作台首页建设中，将由后续迭代交付。</p>
        {state?.storeName && <p>当前门店：{state.storeName}</p>}
      </main>
    </div>
  );
}
