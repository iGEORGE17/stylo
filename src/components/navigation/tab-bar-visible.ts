import { createContext, useContext } from 'react';

/**
 * Whether a bottom tab bar is showing under the current screen. The tab layouts provide it, because
 * the customer tabs hide their bar for guests and a hidden bar still reports a height.
 */
export const TabBarVisibleContext = createContext(false);

export const useTabBarVisible = () => useContext(TabBarVisibleContext);
