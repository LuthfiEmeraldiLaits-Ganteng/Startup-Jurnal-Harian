declare module "*.css";
declare module "*.webp" {
  const src: string;
  export default src;
}
declare module "*.png" {
  const src: string;
  export default src;
}
declare module "*.html" {
  const value: any;
  export default value;
}
