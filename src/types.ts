/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum GameStatus {
  START = 'START',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  WIN = 'WIN',
}

export enum EntityType {
  OBSTACLE_RED = 'OBSTACLE_RED',
  OBSTACLE_GREEN = 'OBSTACLE_GREEN',
  SPIKE = 'SPIKE',
  HEART = 'HEART',
  GOAL = 'GOAL',
}

export interface Entity {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: EntityType;
}

export interface Player {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  lives: number;
}
