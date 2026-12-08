import { test } from "node:test";
import assert from "node:assert/strict";
import { computeJump, speedAt, timeTo } from "../lib/longjump-physics.ts";
import { computeThrow, MAX_MARK } from "../lib/javelin-physics.ts";
import { newX01, scoreAt, throwX01 } from "../lib/darts.ts";
import { legalMoves, newBoard } from "../lib/daam.ts";

const good = { power: 1, angle: 36, run: 1, release: -1, wind: 0 };

test("javelin: stepping over the line or landing flat scores nothing", () => {
  assert.equal(computeThrow({ ...good, release: 0.1 }).distance, 0);
  assert.equal(computeThrow({ ...good, angle: 10 }).distance, 0);
});

test("javelin: a good throw counts and never passes the database limit", () => {
  const { distance } = computeThrow({ ...good, wind: 100 });
  assert.equal(distance, MAX_MARK);
  assert.ok(computeThrow(good).distance > 60);
});

test("long jump: the mark matches the server's longjump_calc", () => {
  const speed = speedAt(timeTo(0));
  const expected = (speed * speed) / 12.4;
  assert.equal(computeJump(0, speed, 21, 0).mark, Math.round(expected * 100) / 100);
});

test("darts: going below zero is a bust and restores the turn", () => {
  const game = throwX01(newX01(10), scoreAt(0, 0));
  assert.equal(game.left, 10);
  assert.equal(game.bust, true);
});

test("daam: both sides open with the same number of moves", () => {
  const board = newBoard();
  assert.ok(legalMoves(board, "w").length > 0);
  assert.equal(legalMoves(board, "w").length, legalMoves(board, "b").length);
});
