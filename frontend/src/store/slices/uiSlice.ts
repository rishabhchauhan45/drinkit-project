import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UIState {
  isCartDrawerOpen: boolean;
  isMobileMenuOpen: boolean;
  isSearchOpen: boolean;
  isTrackingDrawerOpen: boolean;
  trackingOrderId: string;
}

const initialState: UIState = {
  isCartDrawerOpen: false,
  isMobileMenuOpen: false,
  isSearchOpen: false,
  isTrackingDrawerOpen: false,
  trackingOrderId: 'DEMO-894210',
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setCartDrawerOpen: (state, action: PayloadAction<boolean>) => {
      state.isCartDrawerOpen = action.payload;
    },
    toggleCartDrawer: (state) => {
      state.isCartDrawerOpen = !state.isCartDrawerOpen;
    },
    setMobileMenuOpen: (state, action: PayloadAction<boolean>) => {
      state.isMobileMenuOpen = action.payload;
    },
    toggleMobileMenu: (state) => {
      state.isMobileMenuOpen = !state.isMobileMenuOpen;
    },
    setSearchOpen: (state, action: PayloadAction<boolean>) => {
      state.isSearchOpen = action.payload;
    },
    toggleSearch: (state) => {
      state.isSearchOpen = !state.isSearchOpen;
    },
    setTrackingDrawerOpen: (state, action: PayloadAction<boolean>) => {
      state.isTrackingDrawerOpen = action.payload;
    },
    openTrackingForOrder: (state, action: PayloadAction<string>) => {
      state.trackingOrderId = action.payload || 'DEMO-894210';
      state.isTrackingDrawerOpen = true;
    },
    closeAll: (state) => {
      state.isCartDrawerOpen = false;
      state.isMobileMenuOpen = false;
      state.isSearchOpen = false;
      state.isTrackingDrawerOpen = false;
    },
  },
});

export const {
  setCartDrawerOpen,
  toggleCartDrawer,
  setMobileMenuOpen,
  toggleMobileMenu,
  setSearchOpen,
  toggleSearch,
  setTrackingDrawerOpen,
  openTrackingForOrder,
  closeAll,
} = uiSlice.actions;
export default uiSlice.reducer;
