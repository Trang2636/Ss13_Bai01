import {after, before, describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {parseMinCapacity} from '../src/roomFilter.js';
import {startServer} from './server-helper.js';

describe('parseMinCapacity', () => {
  it('treats empty or missing input as no filter', () => {
    for (const raw of [null, undefined, '', '   ']) {
      const result = parseMinCapacity(raw);
      assert.deepEqual(result, {valid: true, value: null, error: ''});
    }
  });

  it('parses positive integers', () => {
    assert.deepEqual(parseMinCapacity('8'), {valid: true, value: 8, error: ''});
    assert.deepEqual(parseMinCapacity(' 20 '), {valid: true, value: 20, error: ''});
    assert.deepEqual(parseMinCapacity('1'), {valid: true, value: 1, error: ''});
  });

  it('rejects negative numbers, zero, decimals, and non-numeric text', () => {
    for (const raw of ['-1', '-8', '0', 'abc', '8a', '8.5', '10 người']) {
      const result = parseMinCapacity(raw);
      assert.equal(result.valid, false, `Expected "${raw}" to be invalid`);
      assert.equal(result.value, null);
      assert.equal(typeof result.error, 'string');
      assert.ok(result.error.length > 0);
    }
  });

  it('rejects integers exceeding Number.MAX_SAFE_INTEGER with a clear message', () => {
    for (const raw of ['9007199254740992', '999999999999999999999']) {
      const result = parseMinCapacity(raw);
      assert.equal(result.valid, false);
      assert.equal(result.value, null);
      assert.match(result.error, /quá lớn/i);
    }
  });
});

describe('GET /api/rooms capacity filter', () => {
  let server;

  before(async () => {
    server = await startServer();
  });

  after(async () => {
    await server.stop();
  });

  it('returns all rooms when minCapacity is omitted or empty', async () => {
    const allRes = await server.api('/api/rooms');
    assert.equal(allRes.status, 200);
    assert.equal(allRes.body.length, 3);

    const emptyRes = await server.api('/api/rooms?date=2027-03-15&minCapacity=');
    assert.equal(emptyRes.status, 200);
    assert.equal(emptyRes.body.length, 3);

    const spacesRes = await server.api('/api/rooms?date=2027-03-15&minCapacity=%20%20');
    assert.equal(spacesRes.status, 200);
    assert.equal(spacesRes.body.length, 3);
  });

  it('filters rooms by minCapacity (e.g., 8 returns rooms with capacity >= 8)', async () => {
    const res8 = await server.api('/api/rooms?minCapacity=8');
    assert.equal(res8.status, 200);
    assert.deepEqual(
      res8.body.map((r) => ({name: r.name, capacity: r.capacity})),
      [
        {name: 'Phòng Trúc', capacity: 10},
        {name: 'Phòng Mai', capacity: 20},
      ],
    );

    const res10 = await server.api('/api/rooms?minCapacity=10');
    assert.equal(res10.status, 200);
    assert.deepEqual(
      res10.body.map((r) => r.name),
      ['Phòng Trúc', 'Phòng Mai'],
    );

    const res20 = await server.api('/api/rooms?minCapacity=20');
    assert.equal(res20.status, 200);
    assert.deepEqual(
      res20.body.map((r) => r.name),
      ['Phòng Mai'],
    );

    const res25 = await server.api('/api/rooms?minCapacity=25');
    assert.equal(res25.status, 200);
    assert.deepEqual(res25.body, []);
  });

  it('combines date and minCapacity while preserving bookedSlots', async () => {
    const res = await server.api('/api/rooms?date=2027-03-15&minCapacity=8');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 2);

    const truc = res.body.find((r) => r.name === 'Phòng Trúc');
    const mai = res.body.find((r) => r.name === 'Phòng Mai');
    assert.ok(truc);
    assert.ok(mai);
    assert.deepEqual(truc.bookedSlots, [{startTime: '13:30', endTime: '14:30'}]);
    assert.deepEqual(mai.bookedSlots, []);
  });

  it('returns 400 with error message for negative numbers, letters, zero, or decimals', async () => {
    for (const bad of ['-5', 'abc', '0', '8.5', '12px']) {
      const res = await server.api(`/api/rooms?date=2027-03-15&minCapacity=${encodeURIComponent(bad)}`);
      assert.equal(res.status, 400, `Expected 400 for minCapacity=${bad}`);
      assert.equal(typeof res.body.error, 'string');
      assert.ok(res.body.error.length > 0);
    }

    const health = await server.api('/api/health');
    assert.equal(health.status, 200);
  });

  it('returns 400 when minCapacity exceeds MAX_SAFE_INTEGER or is duplicated', async () => {
    const overflow = await server.api('/api/rooms?date=2027-03-15&minCapacity=9007199254740992');
    assert.equal(overflow.status, 400);
    assert.match(overflow.body.error, /quá lớn/i);

    const duplicate = await server.api('/api/rooms?date=2027-03-15&minCapacity=8&minCapacity=abc');
    assert.equal(duplicate.status, 400);
    assert.ok(duplicate.body.error.length > 0);
  });
});
