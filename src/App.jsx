import React, { useState, useEffect, useRef } from 'react';
import { Lightbulb, Settings, Activity, Eye, Zap, Type, Power } from 'lucide-react';

const App = () => {
  const [isSwitchOn, setIsSwitchOn] = useState(false);
  const [viewMode, setViewMode] = useState('realistic'); // 'realistic' | 'symbol'
  const [showCurrent, setShowCurrent] = useState(false);
  const [selectedComponent, setSelectedComponent] = useState('bulb'); // 'bulb' | 'motor' | 'voltmeter'
  
  const [isHandLoaded, setIsHandLoaded] = useState(false);
  const [handDetected, setHandDetected] = useState(false);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const isSwitchOnRef = useRef(false);

  // 동적 스크립트 로더
  const loadScript = (src) => {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.crossOrigin = 'anonymous';
      script.onload = resolve;
      script.onerror = reject;
      document.body.appendChild(script);
    });
  };

  // MediaPipe 초기화 및 손 인식 로직
  useEffect(() => {
    let hands;
    let camera;

    const initMediaPipe = async () => {
      try {
        await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js');
        await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js');

        hands = new window.Hands({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
        });

        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 1,
          minDetectionConfidence: 0.6,
          minTrackingConfidence: 0.6
        });

        hands.onResults((results) => {
          if (canvasRef.current && videoRef.current) {
            const canvasCtx = canvasRef.current.getContext('2d');
            canvasCtx.save();
            canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            canvasCtx.drawImage(results.image, 0, 0, canvasRef.current.width, canvasRef.current.height);

            if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
              setHandDetected(true);
              const landmarks = results.multiHandLandmarks[0];
              
              const thumbTip = landmarks[4];
              const indexTip = landmarks[8];
              
              const baseColor = '#06B6D4';
              const activeColor = '#3B82F6';

              canvasCtx.fillStyle = isSwitchOnRef.current ? activeColor : baseColor;
              canvasCtx.beginPath();
              canvasCtx.arc(thumbTip.x * canvasRef.current.width, thumbTip.y * canvasRef.current.height, 6, 0, 2 * Math.PI);
              canvasCtx.fill();
              
              canvasCtx.beginPath();
              canvasCtx.arc(indexTip.x * canvasRef.current.width, indexTip.y * canvasRef.current.height, 6, 0, 2 * Math.PI);
              canvasCtx.fill();

              const distance = Math.sqrt(
                Math.pow(thumbTip.x - indexTip.x, 2) + 
                Math.pow(thumbTip.y - indexTip.y, 2)
              );

              if (distance < 0.05 && !isSwitchOnRef.current) {
                isSwitchOnRef.current = true;
                setIsSwitchOn(true);
              } else if (distance > 0.08 && isSwitchOnRef.current) {
                isSwitchOnRef.current = false;
                setIsSwitchOn(false);
              }
              
              canvasCtx.strokeStyle = isSwitchOnRef.current ? activeColor : 'rgba(6, 182, 212, 0.5)';
              canvasCtx.lineWidth = isSwitchOnRef.current ? 4 : 2;
              canvasCtx.setLineDash(isSwitchOnRef.current ? [] : [5, 5]);
              canvasCtx.beginPath();
              canvasCtx.moveTo(thumbTip.x * canvasRef.current.width, thumbTip.y * canvasRef.current.height);
              canvasCtx.lineTo(indexTip.x * canvasRef.current.width, indexTip.y * canvasRef.current.height);
              canvasCtx.stroke();
              canvasCtx.setLineDash([]);

            } else {
              setHandDetected(false);
              if (isSwitchOnRef.current) {
                isSwitchOnRef.current = false;
                setIsSwitchOn(false);
              }
            }
            canvasCtx.restore();
          }
        });

        if (videoRef.current) {
          camera = new window.Camera(videoRef.current, {
            onFrame: async () => {
              if (videoRef.current) await hands.send({ image: videoRef.current });
            },
            width: 320,
            height: 240
          });
          camera.start();
        }
        setIsHandLoaded(true);
      } catch (error) {
        console.error("MediaPipe Load Error:", error);
      }
    };

    initMediaPipe();

    return () => {
      if (camera) camera.stop();
      if (hands) hands.close();
    };
  }, []);

  const wirePath = "M 480 450 L 650 450 L 650 150 L 150 150 L 150 450 L 320 450";
  const wireColor = viewMode === 'realistic' ? "#94A3B8" : "#334155";
  const wireWidth = viewMode === 'realistic' ? 6 : 2;

  return (
    <div className="min-h-screen bg-white flex flex-col items-center py-8 font-futuristic text-slate-800">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&display=swap');
        
        .font-futuristic {
          font-family: 'Space Grotesk', sans-serif;
        }
        
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        .spin-motor {
          animation: spin 0.3s linear infinite;
        }

        .neon-box {
          box-shadow: 0 0 20px rgba(6, 182, 212, 0.15);
          border: 1px solid rgba(6, 182, 212, 0.3);
        }

        .neon-text {
          text-shadow: 0 0 10px rgba(6, 182, 212, 0.5);
        }
      `}</style>

      {/* Header */}
      <div className="text-center mb-10 w-full max-w-6xl px-4">
        <div className="inline-flex items-center justify-center gap-3 mb-2">
          <div className={`p-2 rounded-lg ${isSwitchOn ? 'bg-cyan-100 text-cyan-500' : 'bg-slate-100 text-slate-400'} transition-colors duration-300`}>
            <Power size={28} />
          </div>
          <h1 className="text-4xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-500">
            VIRTUAL CIRCUIT LAB
          </h1>
        </div>
        <p className="text-slate-500 font-medium tracking-wide">
          카메라 앞에서 <b>엄지와 검지를 붙이면 ON, 떼면 OFF</b> 됩니다.
        </p>
      </div>

      <div className="flex w-full max-w-6xl gap-8 px-4 h-[500px]">
        {/* Left Panel */}
        <div className="w-1/4 flex flex-col gap-6">
          <div className="bg-white p-5 rounded-2xl neon-box flex flex-col h-full relative overflow-hidden">
            <h2 className="text-sm font-bold tracking-widest text-cyan-600 mb-4 flex items-center gap-2 uppercase">
              <Eye size={16} /> Sensor Input
            </h2>
            
            <div className="relative rounded-xl overflow-hidden bg-slate-900 aspect-video flex items-center justify-center border border-slate-700 shadow-inner group">
              <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-cyan-500/50"></div>
              <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-cyan-500/50"></div>
              <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-cyan-500/50"></div>
              <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-cyan-500/50"></div>
              
              {!isHandLoaded && <div className="text-cyan-400 text-xs font-mono tracking-widest animate-pulse">INITIATING AI...</div>}
              <video ref={videoRef} className="hidden" playsInline autoPlay muted></video>
              <canvas 
                ref={canvasRef} 
                className={`w-full h-full object-cover transform scale-x-[-1] opacity-90 ${isHandLoaded ? 'block' : 'hidden'}`} 
                width="320" height="240"
              />
              <div className="absolute bottom-2 inset-x-0 flex justify-center">
                <div className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-wider backdrop-blur-md border ${
                  handDetected ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                }`}>
                  {handDetected ? 'TARGET ACQUIRED' : 'SEARCHING...'}
                </div>
              </div>
            </div>

            <div className="mt-6 flex-grow">
               <div className="flex items-center justify-between mb-2">
                 <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Circuit Status</span>
                 <span className={`text-xs font-bold px-2 py-0.5 rounded ${isSwitchOn ? 'bg-cyan-100 text-cyan-600' : 'bg-slate-100 text-slate-500'}`}>
                   {isSwitchOn ? 'ONLINE' : 'OFFLINE'}
                 </span>
               </div>
               <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                 <div className={`h-full transition-all duration-300 ${isSwitchOn ? 'w-full bg-cyan-400' : 'w-0 bg-slate-300'}`}></div>
               </div>
               <p className="text-xs text-slate-500 mt-6 leading-relaxed">
                 AI 비전 센서가 손가락 거리를 실시간으로 측정하여 가상의 스위치를 물리적으로 제어합니다.
               </p>
            </div>
          </div>
        </div>

        {/* Right Panel */}
        <div className="flex-1 bg-slate-50/50 rounded-2xl border border-slate-200 shadow-sm p-8 flex flex-col items-center justify-center relative overflow-hidden backdrop-blur-sm">
          <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '30px 30px', opacity: 0.3 }}></div>

          <svg viewBox="0 0 800 600" className="w-full h-full max-w-3xl relative z-10">
            <path d={wirePath} fill="none" stroke={wireColor} strokeWidth={wireWidth} strokeLinecap="round" strokeLinejoin="round" />
            
            {/* 전류 파티클 */}
            {showCurrent && isSwitchOn && (
              <>
                <path d={wirePath} fill="none" stroke="#06B6D4" strokeWidth={viewMode === 'realistic' ? 4 : 3} className="drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]" opacity="0.3" strokeLinecap="round" />
                {[0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].map((delay, i) => (
                  <circle key={i} r="5" fill="#22D3EE" className="drop-shadow-[0_0_10px_rgba(34,211,238,1)]">
                    <animateMotion dur="2.5s" repeatCount="indefinite" path={wirePath} begin={`-${delay * 2.5}s`} />
                  </circle>
                ))}
              </>
            )}

            {viewMode === 'realistic' && (
              <g>
                <g transform="translate(400, 450)">
                  <rect x="-75" y="-25" width="150" height="50" rx="8" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
                  <rect x="-75" y="-25" width="40" height="50" rx="8" fill="#0F172A" />
                  <rect x="75" y="-10" width="12" height="20" rx="3" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="2" />
                  <line x1="-10" y1="-25" x2="-10" y2="25" stroke="#E2E8F0" strokeWidth="2" />
                  <line x1="20" y1="-25" x2="20" y2="25" stroke="#E2E8F0" strokeWidth="2" />
                  <text x="-55" y="6" fill="white" fontSize="20" fontWeight="bold">-</text>
                  <text x="55" y="6" fill="#0F172A" fontSize="20" fontWeight="bold">+</text>
                  <text x="5" y="6" fill="#64748B" fontSize="16" fontWeight="bold" textAnchor="middle" className="font-mono">1.5V DC</text>
                </g>

                <g transform="translate(650, 300)">
                  <rect x="-25" y="-70" width="50" height="140" rx="10" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" className="shadow-lg" />
                  <rect x="-15" y="-60" width="30" height="120" rx="5" fill="#F1F5F9" />
                  <circle cx="0" cy="50" r="8" fill="#94A3B8" />
                  <circle cx="0" cy="50" r="4" fill="#F8FAFC" />
                  <circle cx="0" cy="-50" r="8" fill={isSwitchOn ? "#06B6D4" : "#94A3B8"} className="transition-colors duration-300" />
                  <g transform={`rotate(${isSwitchOn ? 0 : -30}, 0, 50)`} style={{ transition: 'transform 0.15s cubic-bezier(0.4, 0, 0.2, 1)' }}>
                    <rect x="-4" y="-55" width="8" height="105" rx="4" fill="#0F172A" />
                    <rect x="-2" y="-45" width="4" height="80" rx="2" fill="#334155" />
                    <circle cx="0" cy="-50" r="10" fill="#0F172A" />
                    <circle cx="0" cy="-50" r="5" fill="#38BDF8" opacity={isSwitchOn ? 1 : 0.2} className="transition-opacity duration-300 drop-shadow-[0_0_5px_rgba(56,189,248,0.8)]" />
                  </g>
                </g>

                <g transform="translate(400, 150)">
                  <rect x="-45" y="-12" width="90" height="24" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
                  <circle cx="-35" cy="0" r="4" fill="#94A3B8" />
                  <circle cx="35" cy="0" r="4" fill="#94A3B8" />
                  
                  {selectedComponent === 'bulb' && (
                    <g transform="translate(0, -35)">
                      {isSwitchOn ? (
                        <circle cx="0" cy="0" r="35" fill="#FEF08A" opacity="0.9" className="drop-shadow-[0_0_30px_rgba(253,224,71,0.8)] transition-all duration-300" />
                      ) : (
                        <circle cx="0" cy="0" r="35" fill="none" stroke="#CBD5E1" strokeWidth="2" />
                      )}
                      <path d="M-12 15 L-6 -10 Q0 -20 6 -10 L12 15" fill="none" stroke={isSwitchOn ? "#FFFFFF" : "#94A3B8"} strokeWidth="3" className="drop-shadow-[0_0_5px_rgba(255,255,255,0.8)]" />
                      <path d="M-18 15 L18 15 L14 30 L-14 30 Z" fill="#CBD5E1" />
                      <rect x="-10" y="30" width="20" height="8" rx="2" fill="#94A3B8" />
                    </g>
                  )}

                  {selectedComponent === 'motor' && (
                    <g transform="translate(0, -35)">
                      <rect x="-35" y="-30" width="70" height="50" rx="8" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
                      <line x1="-20" y1="-30" x2="-20" y2="20" stroke="#E2E8F0" strokeWidth="1" />
                      <line x1="20" y1="-30" x2="20" y2="20" stroke="#E2E8F0" strokeWidth="1" />
                      <circle cx="0" cy="-5" r="16" fill="#0F172A" />
                      <g transform="translate(0, -5)">
                        <g className={isSwitchOn ? "spin-motor" : ""} style={{ transformOrigin: '0px 0px' }}>
                          <ellipse cx="0" cy="-14" rx="5" ry="14" fill="#06B6D4" opacity="0.9" />
                          <ellipse cx="0" cy="14" rx="5" ry="14" fill="#06B6D4" opacity="0.9" />
                          <ellipse cx="-14" cy="0" rx="14" ry="5" fill="#0284C7" opacity="0.9" />
                          <ellipse cx="14" cy="0" rx="14" ry="5" fill="#0284C7" opacity="0.9" />
                          <circle cx="0" cy="0" r="4" fill="#F8FAFC" />
                        </g>
                      </g>
                    </g>
                  )}

                  {selectedComponent === 'voltmeter' && (
                    <g transform="translate(0, -40)">
                      <rect x="-50" y="-30" width="100" height="60" rx="10" fill="#0F172A" stroke="#334155" strokeWidth="2" className="shadow-lg" />
                      <rect x="-40" y="-20" width="80" height="30" rx="4" fill="#020617" stroke="#1E293B" strokeWidth="1" />
                      <text x="0" y="2" fill={isSwitchOn ? "#06B6D4" : "#334155"} fontSize="18" className="font-mono neon-text transition-colors duration-300" fontWeight="bold" textAnchor="middle">
                        {isSwitchOn ? "1.50" : "0.00"} V
                      </text>
                      <text x="0" y="22" fill="#64748B" fontSize="9" fontWeight="bold" letterSpacing="2" textAnchor="middle">DIGITAL METER</text>
                    </g>
                  )}
                </g>
              </g>
            )}

            {viewMode === 'symbol' && (
              <g stroke="#0F172A" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <rect x="350" y="420" width="100" height="60" fill="#F8FAFC" stroke="none" />
                <rect x="620" y="250" width="60" height="100" fill="#F8FAFC" stroke="none" />
                <rect x="350" y="100" width="100" height="100" fill="#F8FAFC" stroke="none" />

                <g transform="translate(400, 450)">
                  <line x1="-30" y1="0" x2="-10" y2="0" />
                  <line x1="-10" y1="-22" x2="-10" y2="22" strokeWidth="4" />
                  <line x1="10" y1="-35" x2="10" y2="35" strokeWidth="2" />
                  <line x1="10" y1="0" x2="30" y2="0" />
                  <text x="-25" y="-25" fill="#0F172A" stroke="none" fontSize="16" fontWeight="bold">-</text>
                  <text x="15" y="-25" fill="#0F172A" stroke="none" fontSize="16" fontWeight="bold">+</text>
                </g>

                <g transform="translate(650, 300)">
                  <circle cx="0" cy="30" r="4" fill="#0F172A" />
                  <circle cx="0" cy="-30" r="4" fill="#0F172A" />
                  <line x1="0" y1="30" x2="0" y2="60" />
                  <line x1="0" y1="-30" x2="0" y2="-60" />
                  {isSwitchOn ? (
                     <line x1="0" y1="30" x2="0" y2="-30" strokeWidth="3" stroke="#06B6D4" className="drop-shadow-[0_0_3px_rgba(6,182,212,0.5)]" />
                  ) : (
                     <line x1="0" y1="30" x2="-22" y2="-18" strokeWidth="3" />
                  )}
                </g>

                <g transform="translate(400, 150)">
                  <line x1="-50" y1="0" x2="-25" y2="0" />
                  <line x1="25" y1="0" x2="50" y2="0" />
                  <circle cx="0" cy="0" r="25" fill="white" />
                  
                  {selectedComponent === 'bulb' && (
                    <g>
                      <line x1="-16" y1="-16" x2="16" y2="16" />
                      <line x1="-16" y1="16" x2="16" y2="-16" />
                    </g>
                  )}
                  {selectedComponent === 'motor' && (
                    <text x="0" y="8" fill="#0F172A" stroke="none" fontSize="24" fontWeight="bold" textAnchor="middle">M</text>
                  )}
                  {selectedComponent === 'voltmeter' && (
                    <text x="0" y="8" fill="#0F172A" stroke="none" fontSize="24" fontWeight="bold" textAnchor="middle">V</text>
                  )}
                </g>
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="w-full max-w-6xl mt-6 px-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] p-4 flex gap-4 justify-between items-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-20"></div>
          <div className="flex items-center gap-3">
            <span className="text-slate-400 font-bold text-xs uppercase tracking-widest ml-2">Modules</span>
            <div className="flex gap-2 bg-slate-50 p-1 rounded-xl border border-slate-100">
              {[
                { id: 'bulb', name: 'LAMP', icon: <Lightbulb size={16} /> },
                { id: 'motor', name: 'MOTOR', icon: <Settings size={16} /> },
                { id: 'voltmeter', name: 'METER', icon: <Activity size={16} /> }
              ].map(comp => (
                <button
                  key={comp.id}
                  onClick={() => setSelectedComponent(comp.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold tracking-wide transition-all duration-300 ${
                    selectedComponent === comp.id 
                      ? 'bg-white text-cyan-600 shadow-sm border border-slate-200' 
                      : 'text-slate-500 hover:text-slate-800 hover:bg-white/50 border border-transparent'
                  }`}
                >
                  {comp.icon} {comp.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowCurrent(!showCurrent)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold tracking-wide transition-all duration-300 border ${
                showCurrent 
                  ? 'bg-cyan-50 text-cyan-700 border-cyan-200 shadow-sm' 
                  : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Zap size={16} className={showCurrent ? "fill-cyan-500 text-cyan-500" : ""} /> 
              FLOW MAP
            </button>
            <button
              onClick={() => setViewMode(prev => prev === 'realistic' ? 'symbol' : 'realistic')}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-sm font-bold tracking-wide transition-colors shadow-md shadow-slate-900/20"
            >
              {viewMode === 'realistic' ? <Type size={16} /> : <Eye size={16} />}
              {viewMode === 'realistic' ? 'SCHEMATIC' : 'REALISTIC'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;