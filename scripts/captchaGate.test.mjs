import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCaptchaGate } from '../src/utils/captchaGate.js';

const setup = () => {
  const waiting = [];
  let retries = 0;
  const gate = createCaptchaGate({ onWaitingChange: (v) => waiting.push(v) });
  const obtain = () => gate.obtain(() => { retries += 1; });
  return { gate, obtain, waiting, retries: () => retries };
};

test('CAPTCHA: có token sẵn thì đi ngay, và token chỉ dùng được một lần', async () => {
  const { gate, obtain, waiting } = setup();
  gate.accept('t1');
  assert.equal(await obtain(), 't1');
  assert.deepEqual(waiting, []);

  const second = obtain();
  gate.accept('t2');
  assert.equal(await second, 't2');
});

test('CAPTCHA: bấm trước khi kiểm tra xong thì chờ rồi tự đi tiếp', async () => {
  const { gate, obtain, waiting } = setup();
  const pending = obtain();
  assert.deepEqual(waiting, [true]);
  gate.accept('t1');
  assert.equal(await pending, 't1');
  assert.deepEqual(waiting, [true, false]);
});

test('CAPTCHA: bấm hai lần khi đang chờ chỉ gửi một request', async () => {
  const { gate, obtain } = setup();
  const first = obtain();
  assert.equal(await obtain(), null);
  gate.accept('t1');
  assert.equal(await first, 't1');
});

test('CAPTCHA: lỗi giữa lúc chờ thì mở khoá nút, bấm lại thì chạy lại từ đầu', async () => {
  const { gate, obtain, waiting, retries } = setup();
  const first = obtain();
  gate.fail();
  assert.equal(await first, null);
  assert.deepEqual(waiting, [true, false]);

  const again = obtain();
  assert.equal(retries(), 1);
  gate.accept('t1');
  assert.equal(await again, 't1');
});

test('CAPTCHA: widget không chạy được thì không bao giờ treo nút ở trạng thái chờ', async () => {
  const { gate, obtain, waiting, retries } = setup();
  gate.fail({ blocked: true });
  assert.equal(await obtain(), null);
  assert.equal(retries(), 0);
  assert.deepEqual(waiting, []);

  gate.ready(); // script tới muộn
  gate.accept('t1');
  assert.equal(await obtain(), 't1');
});

test('CAPTCHA: token hết hạn không được gửi đi; rời màn hình thì huỷ lượt chờ', async () => {
  const { gate, obtain } = setup();
  gate.accept('cu');
  gate.expire();
  const pending = obtain();
  gate.clear();
  assert.equal(await pending, null);
});
