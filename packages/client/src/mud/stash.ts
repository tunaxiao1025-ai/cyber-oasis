import { createStash } from "@latticexyz/stash/internal";
import mudConfig from "contracts/mud.config";

export const stash = createStash(mudConfig);
