import { mock } from "bun:test";
import * as mockObsidian from "./mocks/obsidian";

mock.module("obsidian", () => mockObsidian);
