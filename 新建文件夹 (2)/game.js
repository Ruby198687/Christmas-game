const { launch } = require('./tour');

const canvas = wx.createCanvas();
const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
const menu = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null;
const view = launch({
  canvas,
  width: windowInfo.windowWidth,
  height: windowInfo.windowHeight,
  density: Math.min(3, windowInfo.pixelRatio || 1),
  top: Math.max(windowInfo.statusBarHeight || 0, menu ? menu.bottom : 0),
  bottom: windowInfo.safeArea ? windowInfo.windowHeight - windowInfo.safeArea.bottom : 0,
  image: () => wx.createImage(),
  onAssetError: name => { view.assetError = name; console.error('[SnowyTown] asset failed:', name); },
  request: callback => requestAnimationFrame(callback),
  cancel: id => cancelAnimationFrame(id),
});

wx.onTouchEnd(event => {
  const touch = event.changedTouches[0];
  if (touch) view.tap(touch.clientX == null ? touch.pageX : touch.clientX, touch.clientY == null ? touch.pageY : touch.clientY);
});
wx.onHide(view.pause);
wx.onShow(view.resume);
