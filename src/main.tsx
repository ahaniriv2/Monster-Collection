import {StrictMode,Component,type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import {initialize} from './lib/db';
import './style.css';
class ErrorBoundary extends Component<{children:ReactNode},{error:boolean}>{state={error:false};static getDerivedStateFromError(){return {error:true};}render(){return this.state.error?<div className="boot"><h1>Не удалось открыть приложение</h1><p>Перезагрузите страницу. Локальная коллекция не удаляется.</p><button onClick={()=>location.reload()}>Перезагрузить</button></div>:this.props.children;}}
const root=createRoot(document.getElementById('root')!);
root.render(<div className="boot">Открываем Monster Collection…</div>);
initialize().then(()=>root.render(<StrictMode><ErrorBoundary><App/></ErrorBoundary></StrictMode>)).catch(()=>root.render(<div className="boot"><h1>Хранилище недоступно</h1><p>Разрешите хранение данных в Safari и проверьте свободное место. Не очищайте данные сайта, если здесь уже есть коллекция.</p><button onClick={()=>location.reload()}>Попробовать снова</button></div>));
