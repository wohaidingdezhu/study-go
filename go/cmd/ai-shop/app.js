// 本页只消费自家 Go 服务发出的单行 data 事件，不需要额外的前端依赖。
const form = document.querySelector('form');
const question = document.querySelector('#question');
const steps = document.querySelector('#steps');
const statusText = document.querySelector('#status');
const reply = document.querySelector('#reply');
const stopButton = document.querySelector('#stop');

document.querySelector('#examples').onclick = event => {
  if (event.target.matches('button')) question.value = event.target.textContent;
};

// 网络的一次读取可能只有半个汉字，也可能包含多条事件。
// TextDecoderStream 负责拼好字符，pending 留住尚未遇到空行的半条消息。
async function readEvents(response) {
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = '';
  const labels = { mode: '运行方式', tool: '请求工具', source: '找到依据', empty: '没有依据' };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) throw new Error('连接提前结束，答案可能不完整');
      pending += value;
      const events = pending.split('\n\n');
      pending = events.pop();
      for (const event of events) {
        const { kind, text } = JSON.parse(event.slice('data: '.length));
        if (kind === 'done') return;
        if (kind === 'error') throw new Error(text);
        if (kind === 'delta') {
          // 使用文本节点展示模型输出，避免把模型写出的标签当作网页代码。
          reply.append(text);
        } else {
          const item = document.createElement('li');
          item.textContent = labels[kind] + ' · ' + text;
          steps.append(item);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

form.onsubmit = async event => {
  event.preventDefault();
  if (!question.value.trim() || question.disabled) return;
  const controller = new AbortController();
  stopButton.onclick = () => controller.abort();
  for (const el of form.elements) el.disabled = el !== stopButton;
  steps.replaceChildren();
  reply.replaceChildren();
  statusText.textContent = '正在查询…';
  try {
    const response = await fetch('/ask', {
      method: 'POST', signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: question.value }),
    });
    if (!response.ok) throw new Error(await response.text());
    await readEvents(response);
    statusText.textContent = '回答结束';
  } catch (error) {
    statusText.textContent = controller.signal.aborted ? '已停止' : error.message;
  } finally {
    for (const el of form.elements) el.disabled = el === stopButton;
  }
};
