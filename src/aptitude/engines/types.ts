import * as THREE from 'three';
import { AptitudeQuestion, SolvedQuestionData } from '../types';

export interface SimulationEngineInstance {
  group: THREE.Group;
  update(progress: number, timeSec: number, solved: SolvedQuestionData): void;
  dispose(): void;
}

export type EngineFactory = (question: AptitudeQuestion, solved: SolvedQuestionData) => SimulationEngineInstance;
