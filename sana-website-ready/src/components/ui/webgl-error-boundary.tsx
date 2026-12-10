import React from 'react';
export class WebGLErrorBoundary extends React.Component<{fallback: React.ReactNode, children: React.ReactNode},{hasError:boolean}> {
  state = {hasError:false};
  static getDerivedStateFromError(){return {hasError:true};}
  render(){return this.state.hasError ? this.props.fallback : this.props.children;}
}
export const WebGLFallback = ({className}:{className?:string}) => (
  <div className={className} style={{background:'linear-gradient(135deg,#0f0f23,#FF1493)',width:'100%',height:'100%'}}/>
);
