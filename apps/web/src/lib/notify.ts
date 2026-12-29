/**
 * Sends a warning to the owner's other phone through ntfy.sh, a free and open service. Whoever knows
 * the name of the channel can read it, so the name is long and random.
 */
const SERVER = 'https://ntfy.sh';

export const newChannel = () =>
  `meter-${[...crypto.getRandomValues(new Uint8Array(10))].map((n) => (n % 36).toString(36)).join('')}`;

export const channelAddress = (channel: string) => `${SERVER}/${channel}`;

export async function send(channel: string, message: string, urgent: boolean): Promise<boolean> {
  try {
    const response = await fetch(SERVER, {
      method: 'POST',
      body: JSON.stringify({
        topic: channel,
        title: 'Your electricity meter',
        message,
        priority: urgent ? 4 : 3,
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
