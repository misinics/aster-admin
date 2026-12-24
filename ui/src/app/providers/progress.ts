import NProgress from "nprogress";

NProgress.configure({
  easing: "ease",
  minimum: 0.12,
  showSpinner: false,
  speed: 360,
  trickleSpeed: 180
});

export default NProgress;
