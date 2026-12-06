import badJson from "../jobs/bad.json";
import longJson from "../jobs/long.json";
import shortJson from "../jobs/short.json";
import profileJson from "../profile.json";
import { parseJob } from "./schema";
import type { Profile } from "./types";

export const jobs = [parseJob(shortJson), parseJob(longJson), parseJob(badJson)];
export const profile = profileJson as Profile;
