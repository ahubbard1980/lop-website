/** The game client. Opens in a new tab everywhere on the site. */
export const PLAY_URL = 'https://play.leylinesofpower.com/';
/** Opens the game straight into its tutorial. */
export const TUTORIAL_URL = `${PLAY_URL}?tutorial`;
/** Opens the game's setup with this Nexus Lord and their starter deck chosen. */
export const playAsUrl = (lord: string) => `${PLAY_URL}?lord=${lord}&deck=starter`;
