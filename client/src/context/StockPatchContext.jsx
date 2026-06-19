import React, { createContext, useContext } from 'react';

// Provides a map of { [productId]: stockData } from live socket updates.
// ProductCard reads from this to show real-time stock without re-fetching.
export const StockPatchContext = createContext({});
export const useStockPatch = () => useContext(StockPatchContext);
