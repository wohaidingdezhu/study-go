import { useEffect, useState } from 'react';

// 请求对象在内容改变时才替换。离开课程或撤回操作时释放独立线程。
export function useSqlWorker(request) {
  const [response, receive] = useState(null);
  // 只把本次请求的结果放到图下。切换例子或翻页时丢弃旧线程和旧结果。
  useEffect(() => {
    let worker;
    let timer;
    function stop() { clearTimeout(timer); worker?.terminate(); }
    function finish(data) { stop(); receive({ ...data, request }); }
    try {
      worker = new Worker(new URL(__SQL_WORKER__, document.baseURI));
      worker.onmessage = ({ data }) => finish(data);
      worker.onerror = () => finish({ error: 'SQLite 加载失败，请检查网络并重试。' });
      timer = setTimeout(() => finish({ error: '等待超过 15 秒，请检查网络或简化查询。' }), 15000);
      worker.postMessage(request.steps ? { steps: request.steps, approval: request.approval } : request.text);
    } catch { finish({ error: '浏览器未能启动 SQLite。请刷新页面重试。' }); }
    return stop;
  }, [request]);
  const busy = response?.request !== request;
  return { busy, response };
}
