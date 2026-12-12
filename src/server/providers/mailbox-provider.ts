export type ProviderName = "google" | "microsoft";

export type ProvisionInput = {
  orderId: string;
  index: number;
  delayMs?: number;        // fixed override; defaults to random 2000-4000
  random?: () => number;   // injectable; defaults to Math.random
};

export type ProvisionResult = {
  ok: boolean;
  error?: string;
};

export const DEFAULT_FAILURE_RATE = 0.2;
export const DEFAULT_DELAY_MIN = 2000;
export const DEFAULT_DELAY_MAX = 4000;

export interface MailboxProvider {
  readonly name: ProviderName;
  provision(input: ProvisionInput): Promise<ProvisionResult>;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomDelay(min: number, max: number, random: () => number): number {
  return Math.floor(random() * (max - min + 1)) + min;
}

abstract class BaseProvider implements MailboxProvider {
  constructor(
    readonly name: ProviderName,
    readonly failureRate: number = DEFAULT_FAILURE_RATE,
    readonly delayMin: number = DEFAULT_DELAY_MIN,
    readonly delayMax: number = DEFAULT_DELAY_MAX,
  ) {}

  async provision(input: ProvisionInput): Promise<ProvisionResult> {
    const random = input.random ?? Math.random;
    const delay = input.delayMs ?? randomDelay(this.delayMin, this.delayMax, random);
    await sleep(delay);
    if (random() < this.failureRate) {
      return { ok: false, error: `${this.name} provisioning failed` };
    }
    return { ok: true };
  }
}

export class GoogleProvider extends BaseProvider {
  constructor() {
    super("google");
  }
}

export class MicrosoftProvider extends BaseProvider {
  constructor() {
    super("microsoft");
  }
}

const PROVIDERS: Record<ProviderName, () => MailboxProvider> = {
  google: () => new GoogleProvider(),
  microsoft: () => new MicrosoftProvider(),
};

export function createProvider(provider: ProviderName): MailboxProvider {
  const build = PROVIDERS[provider];
  if (!build) throw new Error(`Unknown provider: ${provider}`);
  return build();
}

export { BaseProvider, sleep };
