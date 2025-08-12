// Pantalla principal del juego Tetris Lulero
// Conecta con: components/TetrisGame, components/GameStats, components/GameControls, components/NextPiece
// Controla el estado global del juego, el menú, la pausa y la lógica de reinicio

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Alert,
  StatusBar,
  TouchableWithoutFeedback,
  Platform,
  // import { Slider } from 'react-native'; // No existe en RN, usar @react-native-community/slider si está disponible
} from 'react-native';
import { TetrisGame } from '@/components/TetrisGame'; // Lógica y renderizado del juego principal
import { GameStats } from '@/components/GameStats'; // Muestra score, nivel y líneas
import { GameControls } from '@/components/GameControls'; // Botones de movimiento
import type { TetrisGameRef } from '@/components/TetrisGame';
import { NextPiece } from '@/components/NextPiece'; // Muestra la próxima pieza
import type { Tetromino } from '@/utils/tetrisConstants'; // Tipos de pieza
import { createAudioPlayer } from 'expo-audio';
import Slider from '@react-native-community/slider'; // Import estático para asegurar que el slider se muestre
import { createEmptyBoard } from '@/utils/tetrisUtils';
import { useNavigation } from 'expo-router';
import { Audio } from 'expo-av';

const { width, height } = Dimensions.get('window');

// Valores simples basados en plataforma
const isWeb = Platform.OS === 'web';
const isDesktop = Platform.OS === 'web'; // Simplificado para evitar problemas

  // Función para reproducir el sonido usando la ruta correcta
  const playSound = async () => {
    console.log('🔊 Intentando reproducir sonido...');
    const isWeb = Platform.OS === 'web';

    if (isWeb) {
      // HTML5 Audio para web
      try {
        // Verificar que window existe antes de usarlo
        if (typeof window === 'undefined') return;
        
        const audio = new (window as any).Audio(require('../../assets/audio/retro-explode.mp3'));
        audio.volume = 0.7;
        await audio.play();
        console.log('Sonido de acople reproducido exitosamente (HTML5)');
      } catch (e) {
        console.error('Error reproduciendo sonido de acople (HTML5):', e);
      }
    } else {
      // expo-audio para móvil
      try {
        const player = createAudioPlayer(require('../../assets/audio/retro-explode.mp3'));
        player.play();
        console.log('Sonido de acople reproducido exitosamente (expo-audio)');
      } catch (e) {
        console.error('Error reproduciendo sonido de acople (expo-audio):', e);
      }
    }
  };

// Traducciones para los textos del juego
const translations = {
  en: {
    title: 'TETRIS LULERO',
    subtitle: 'Classic Retro Edition',
    start: 'START GAME',
    settings: 'Settings',
    instructions: 'Use the controls to move and rotate pieces.\nComplete lines to score points!',
    language: 'Language',
    music: 'Music',
    sfx: 'SFX',
    back: 'Back to menu',
    configTitle: 'Settings',
    paused: 'PAUSED',
    resume: 'RESUME',
    pause: 'PAUSE',
    menu: 'Menu',
    gameOver: 'GAME OVER',
    score: 'Score',
    playAgain: 'Play Again',
    keyboardHelp: 'Keyboard Controls',
    move: 'Move',
    rotate: 'Rotate',
    drop: 'Hard Drop',
    selected: 'Selected',
  },
  es: {
    title: 'TETRIS LULERO',
    subtitle: 'Edición Retro Clásica',
    start: 'INICIAR JUEGO',
    settings: 'Configuración',
    instructions: 'Usa los controles para mover y rotar piezas.\n¡Completa líneas para ganar puntos!',
    language: 'Idioma',
    music: 'Música',
    sfx: 'SFX',
    back: 'Volver al menú',
    configTitle: 'Configuración',
    paused: 'PAUSA',
    resume: 'CONTINUAR',
    pause: 'PAUSA',
    menu: 'Menú',
    gameOver: 'FIN DEL JUEGO',
    score: 'Puntaje',
    playAgain: 'Jugar de nuevo',
    keyboardHelp: 'Controles de teclado',
    move: 'Mover',
    rotate: 'Rotar',
    drop: 'Caer rápido',
    selected: 'Seleccionado',
  },
  ru: {
    title: 'ТЕТРИС ЛУЛЕРО',
    subtitle: 'Классическое Ретро Издание',
    start: 'НАЧАТЬ ИГРУ',
    settings: 'Настройки',
    instructions: 'Используйте кнопки для перемещения и вращения фигур.\nЗаполняйте линии, чтобы набирать очки!',
    language: 'Язык',
    music: 'Музыка',
    sfx: 'Звуки',
    back: 'Назад в меню',
    configTitle: 'Настройки',
    paused: 'ПАУЗА',
    resume: 'ПРОДОЛЖИТЬ',
    pause: 'ПАУЗА',
    menu: 'Меню',
    gameOver: 'ИГРА ОКОНЧЕНА',
    score: 'Счёт',
    playAgain: 'Играть снова',
    keyboardHelp: 'Управление с клавиатуры',
    move: 'Двигать',
    rotate: 'Повернуть',
    drop: 'Быстрое падение',
    selected: 'Выбрано',
  },
  zh: {
    title: '俄罗斯方块 LULERO',
    subtitle: '经典复古版',
    start: '开始游戏',
    settings: '设置',
    instructions: '使用控制键移动和旋转方块。\n消除行获得分数！',
    language: '语言',
    music: '音乐',
    sfx: '音效',
    back: '返回菜单',
    configTitle: '设置',
    paused: '暂停',
    resume: '继续',
    pause: '暂停',
    menu: '菜单',
    gameOver: '游戏结束',
    score: '得分',
    playAgain: '再玩一次',
    keyboardHelp: '键盘操作',
    move: '移动',
    rotate: '旋转',
    drop: '快速下落',
    selected: '已选择',
  },
};

// Mapeo de idioma visible a código
const languageMap = {
  'Inglés': 'en',
  'Español': 'es',
  'Ruso': 'ru',
  'Chino': 'zh',
};

// Componente para slider multiplataforma (web y móvil)
function MusicVolumeSlider({ value, onValueChange, disabled }: { value: number, onValueChange: (v: number) => void, disabled?: boolean }) {
  if (Platform.OS === 'web') {
    return (
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={value}
        disabled={disabled}
        style={{ width: 180, margin: 8 }}
        onChange={e => onValueChange(Number(e.target.value))}
      />
    );
  }
  return (
    <Slider
      style={{ width: 180, height: 40 }}
      minimumValue={0}
      maximumValue={1}
      value={value}
      onValueChange={onValueChange}
      minimumTrackTintColor="#00d4ff"
      maximumTrackTintColor="#888"
      thumbTintColor="#00d4ff"
      disabled={disabled}
    />
  );
}

export default function TetrisScreen() {
  // Estado global del juego
  const [gameState, setGameState] = useState('menu'); // 'menu', 'playing', 'paused', 'gameOver', 'settings'
  // Estado real del juego para TetrisGame
  const [gameViewState, setGameViewState] = useState<'playing' | 'paused'>('paused');
  // Estado del juego movido al padre
  const [board, setBoard] = useState(createEmptyBoard());
  const [currentPiece, setCurrentPiece] = useState<Tetromino | null>(null);
  const [nextPiece, setNextPiece] = useState<Tetromino | null>(null);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const gameRef = useRef<TetrisGameRef>(null); // Ref para controlar métodos del juego
  const [shouldStart, setShouldStart] = useState(false); // Controla inicio seguro de partida
  const [finalScore, setFinalScore] = useState(0); // Guarda el puntaje final para el overlay
  // const audioRef = useRef<Audio.Sound | null>(null); // Comentado temporalmente
  // const isFullscreen = useFullscreen(); // Simplificado
  // const isDesktop = useIsDesktop(); // Simplificado

  // Ref para la música de fondo
  const musicPlayerRef = useRef<Audio.Sound | null>(null);

  // Funciones de música usando expo-av
  const playMainTheme = async () => {
    try {
      if (musicPlayerRef.current) {
        const status = await musicPlayerRef.current.getStatusAsync();
        if (status.isLoaded) {
          await musicPlayerRef.current.replayAsync();
          return;
        } else {
          // Si existe pero no está cargado, intenta descargarlo y crear uno nuevo
          await musicPlayerRef.current.unloadAsync();
          musicPlayerRef.current = null;
        }
      }
      const { sound } = await Audio.Sound.createAsync(
        require('../../audio/Puppy_FULL_SONG_MusicGPT.mp3'),
        { shouldPlay: true, isLooping: true, volume: musicVolume }
      );
      musicPlayerRef.current = sound;
    } catch (e) {
      console.error('Error reproduciendo música de fondo:', e);
    }
  };

  const stopMainTheme = async () => {
    try {
      if (musicPlayerRef.current) {
        await musicPlayerRef.current.stopAsync();
        await musicPlayerRef.current.unloadAsync();
        musicPlayerRef.current = null;
        console.log('Música de fondo detenida');
      }
    } catch (e) {
      console.error('Error deteniendo música de fondo:', e);
    }
  };

  // Funciones seguras para manipular el sound solo si está cargado
  const safeSetVolume = async (volume: number) => {
    if (musicPlayerRef.current) {
      const status = await musicPlayerRef.current.getStatusAsync();
      if (status.isLoaded) {
        await musicPlayerRef.current.setVolumeAsync(volume);
      }
    }
  };
  const safePause = async () => {
    if (musicPlayerRef.current) {
      const status = await musicPlayerRef.current.getStatusAsync();
      if (status.isLoaded) {
        await musicPlayerRef.current.pauseAsync();
      }
    }
  };
  const safePlay = async () => {
    if (musicPlayerRef.current) {
      const status = await musicPlayerRef.current.getStatusAsync();
      if (status.isLoaded) {
        await musicPlayerRef.current.playAsync();
      }
    }
  };

  // Fade out de la música (simple: baja volumen y pausa)
  const fadeOutMusic = async (duration = 1000) => {
    try {
      if (!musicPlayerRef.current) return;
      const status = await musicPlayerRef.current.getStatusAsync();
      if (!status.isLoaded) return;
      await musicPlayerRef.current.setVolumeAsync(0);
      await musicPlayerRef.current.pauseAsync();
    } catch (e) {
      console.error('Error en fade out:', e);
    }
  };

  // Fade in de la música (simple: sube volumen y reproduce)
  const fadeInMusic = async (duration = 1000) => {
    try {
      if (!musicPlayerRef.current) return;
      const status = await musicPlayerRef.current.getStatusAsync();
      if (!status.isLoaded) return;
      await musicPlayerRef.current.setVolumeAsync(musicVolume);
      await musicPlayerRef.current.playAsync();
    } catch (e) {
      console.error('Error en fade in:', e);
    }
  };

  // Inicia una nueva partida (solo desde menú o reinicio)
  const startGame = () => {
    setScore(0);
    setLevel(1);
    setLines(0);
    setGameState('playing');
    setGameViewState('playing');
    setShouldStart(true); // Espera a que el ref esté listo
    playMainTheme();
  };

  // Efecto: solo inicia el juego cuando el ref está listo y el estado es 'playing'
  useEffect(() => {
    if (shouldStart && gameState === 'playing' && gameRef.current) {
      gameRef.current.startGame();
      setShouldStart(false);
    }
  }, [shouldStart, gameState, gameRef.current]);

  // Pausa y reanuda la partida (no reinicia el tablero)
  const pauseGame = () => {
    if (gameState === 'playing') {
      setGameState('paused');
      setGameViewState('paused');
      gameRef.current?.pauseGame();
      fadeOutMusic(); // Fade out al pausar
    } else if (gameState === 'paused') {
      setGameState('playing');
      setGameViewState('playing');
      gameRef.current?.resumeGame();
      fadeInMusic(); // Fade in al reanudar
    }
  };

  // Lógica de fin de partida, muestra alerta y permite reiniciar o volver al menú
  const gameOver = (score: number) => {
    setFinalScore(score);
    setGameState('gameOver');
    stopMainTheme();
  };

  // Recibe actualizaciones de score, líneas y nivel desde TetrisGame
  const onScoreUpdate = (newScore: number, newLines: number, newLevel: number) => {
    setScore(newScore);
    setLines(newLines);
    setLevel(newLevel);
  };

  // Soporte para controles de teclado en desktop
  useEffect(() => {
    if (!(gameState === 'playing' && isDesktop)) return;
    
    // Verificar que window existe antes de usarlo
    if (typeof window === 'undefined') return;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      console.log('Tecla presionada:', e.key);
      if (!gameRef.current) return;
      switch (e.key.toLowerCase()) {
        case 'a':
          gameRef.current.moveLeft();
          break;
        case 'd':
          gameRef.current.moveRight();
          break;
        case 'r':
          gameRef.current.rotate();
          break;
        case 's':
          if (gameRef.current.softDrop) gameRef.current.softDrop();
          break;
        case ' ':
          e.preventDefault();
          console.log('Barra espaciadora presionada - llamando drop');
          gameRef.current.drop();
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);

  // Estado para mostrar la lista de idiomas
  const [showLanguageList, setShowLanguageList] = useState(false);
  // Estado para el idioma seleccionado
  const [language, setLanguage] = useState<'en' | 'es' | 'ru' | 'zh'>('es');
  const t = translations[language];
  // Estado para mostrar la lista de música
  const [showMusicList, setShowMusicList] = useState(false);
  // Estado para volumen y encendido de música
  const [musicVolume, setMusicVolume] = useState(0.7);
  const [musicOn, setMusicOn] = useState(true);
  // Estado para saber si se entra a configuración desde pausa
  const [settingsReturnToPaused, setSettingsReturnToPaused] = useState(false);

  // Sincronizar el volumen de la música de fondo cuando cambia musicVolume
  useEffect(() => {
    if (musicPlayerRef.current) {
      safeSetVolume(musicVolume);
    }
  }, [musicVolume]);

  // Sincronizar el encendido/apagado de la música
  useEffect(() => {
    if (!musicPlayerRef.current) return;
    if (musicOn) {
      // Solo reproducir si el juego está en playing
      if (gameState === 'playing') {
        safePlay();
      }
      safeSetVolume(musicVolume);
    } else {
      safePause();
    }
  }, [musicOn, gameState]);

  // Si no tienes instalado '@react-native-community/slider', instálalo con:
  // expo install @react-native-community/slider
  let SliderComponent: any;
  try {
    SliderComponent = require('@react-native-community/slider').default;
  } catch {
    SliderComponent = () => null;
  }

  const navigation = useNavigation();
  useEffect(() => {
    navigation.setParams({ showTabBar: gameState === 'menu' || gameState === 'paused' });
  }, [gameState]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0f0f23" />
      
      {/* Menú principal */}
      {gameState === 'menu' && (
        <View style={styles.menuContainer}>
          {/* Título principal */}
          <Text style={styles.title}>{t.title}</Text>
          <Text style={styles.subtitle}>{t.subtitle}</Text>
          {/* Botón para iniciar partida */}
          <TouchableOpacity style={styles.startButton} onPress={startGame}>
            <Text style={styles.startButtonText}>{t.start}</Text>
          </TouchableOpacity>
          {/* Botón de configuración */}
          <TouchableOpacity style={styles.settingsButton} onPress={() => setGameState('settings')}>
            <Text style={styles.settingsButtonText}>{t.settings}</Text>
          </TouchableOpacity>
          <Text style={styles.instructions}>{t.instructions}</Text>
        </View>
      )}

      {/* Pantalla de configuración */}
      {gameState === 'settings' && (
        <View style={styles.settingsContainer}>
          <Text style={styles.settingsTitle}>{t.configTitle}</Text>
          {/* Botón de Idioma */}
          <TouchableOpacity style={styles.settingsOptionButton} onPress={() => setShowLanguageList(!showLanguageList)}>
            <Text style={styles.settingsOptionButtonText}>{t.language}</Text>
          </TouchableOpacity>
          {/* Lista de idiomas */}
          {showLanguageList && (
            <View style={styles.languageListContainer}>
              {(['Inglés', 'Español', 'Ruso', 'Chino'] as (keyof typeof languageMap)[]).map((lang) => {
                const code = languageMap[lang] as 'en' | 'es' | 'ru' | 'zh';
                const isSelected = language === code;
                return (
                  <TouchableOpacity
                    key={lang}
                    style={[styles.languageItem, isSelected && { backgroundColor: '#222' }]}
                    onPress={() => {
                      setShowLanguageList(false);
                      setLanguage(code);
                    }}
                  >
                    <Text style={styles.languageItemText}>
                      {lang} {isSelected ? `(${t.selected})` : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
          {/* Botón de Música */}
          <TouchableOpacity style={styles.settingsOptionButton} onPress={() => setShowMusicList(!showMusicList)}>
            <Text style={styles.settingsOptionButtonText}>{t.music}</Text>
          </TouchableOpacity>
          {/* Lista de música: volumen y on/off */}
          {showMusicList && (
            <View style={styles.musicListContainer}>
              <Text style={styles.musicLabel}>{t.music} {musicOn ? 'On' : 'Off'}</Text>
              <MusicVolumeSlider
                value={musicVolume}
                onValueChange={setMusicVolume}
                disabled={!musicOn}
              />
              <Text style={styles.musicVolumeText}>{Math.round(musicVolume * 100)}%</Text>
              <TouchableOpacity
                style={[styles.musicToggleButton, { backgroundColor: musicOn ? '#00d4ff' : '#888' }]}
                onPress={() => setMusicOn((prev) => !prev)}
              >
                <Text style={styles.musicToggleButtonText}>{musicOn ? 'Off' : 'On'}</Text>
              </TouchableOpacity>
            </View>
          )}
          {/* Botón de SFX */}
          <TouchableOpacity style={styles.settingsOptionButton} onPress={() => Alert.alert(t.sfx, 'Función de control de efectos de sonido próximamente.')}> 
            <Text style={styles.settingsOptionButtonText}>{t.sfx}</Text>
          </TouchableOpacity>
          {/* Botón de volver dinámico */}
          <TouchableOpacity
            style={styles.settingsBackButton}
            onPress={() => {
              if (settingsReturnToPaused) {
                setGameState('paused');
                setSettingsReturnToPaused(false);
              } else {
                setGameState('menu');
              }
            }}
          >
            <Text style={styles.settingsBackButtonText}>
              {settingsReturnToPaused ? t.resume : t.back}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Juego en curso o en pausa */}
      {(gameState === 'playing' || gameState === 'paused') && (
        <View style={styles.gameContainer}>
          {/* Header: score, nivel, líneas, próxima pieza y botón de pausa */}
          <View style={styles.gameHeader}>
            <GameStats score={score} level={level} lines={lines} />
            <View style={styles.nextPieceContainer}>
              <NextPiece piece={nextPiece} size="small" />
            </View>
            <TouchableOpacity style={styles.pauseButton} onPress={pauseGame}>
              <Text style={styles.pauseButtonText}>
                {gameState === 'paused' ? t.resume : t.pause}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tablero y controles laterales: TetrisGame siempre renderizado pero oculto si no es playing/paused */}
          <View style={styles.gameBoardContainer}>
            <View style={{ display: (gameState === 'playing' || gameState === 'paused') ? 'flex' : 'none' }}>
              <TetrisGame
                ref={gameRef}
                gameState={gameViewState}
                onGameOver={gameOver}
                onScoreUpdate={onScoreUpdate}
                level={level}
                setLevel={setLevel}
                onNextPieceChange={setNextPiece}
                board={board}
                setBoard={setBoard}
                currentPiece={currentPiece}
                setCurrentPiece={setCurrentPiece}
                nextPiece={nextPiece}
                setNextPiece={setNextPiece}
                score={score}
                setScore={setScore}
                lines={lines}
                setLines={setLines}
              />
            </View>

            {/* D-PAD CLÁSICO TRANSPARENTE */}
            {(gameState === 'playing' && !isWeb) && (
              <View style={styles.dpadContainer} pointerEvents="box-none">
                {/* Arriba (rotar) */}
                <TouchableOpacity
                  style={[styles.dpadButton, styles.dpadUp]}
                  activeOpacity={0.6}
                  onPress={() => gameRef.current?.rotate()}
                >
                </TouchableOpacity>
                {/* Izquierda */}
                <TouchableOpacity
                  style={[styles.dpadButton, styles.dpadLeft]}
                  activeOpacity={0.6}
                  onPress={() => gameRef.current?.moveLeft()}
                >
                </TouchableOpacity>
                {/* Derecha */}
                <TouchableOpacity
                  style={[styles.dpadButton, styles.dpadRight]}
                  activeOpacity={0.6}
                  onPress={() => gameRef.current?.moveRight()}
                >
                </TouchableOpacity>
                {/* Abajo (drop paulatino) */}
                <TouchableOpacity
                  style={[styles.dpadButton, styles.dpadDown]}
                  activeOpacity={0.6}
                  onPressIn={() => gameRef.current?.hardDrop()}
                  onPressOut={() => gameRef.current?.cancelDrop()}
                >
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Overlay de pausa, reanuda tocando */}
      {gameState === 'paused' && (
        <TouchableWithoutFeedback onPress={pauseGame}>
          <View style={styles.pauseOverlay}>
            <Text style={styles.pauseText}>{t.paused}</Text>
            <TouchableOpacity style={styles.gameOverButton} onPress={() => setGameState('menu')}>
              <Text style={styles.gameOverButtonText}>{t.menu}</Text>
            </TouchableOpacity>
            {/* Botón de configuración en pausa */}
            <TouchableOpacity style={styles.gameOverButton} onPress={() => {
              setSettingsReturnToPaused(true);
              setGameState('settings');
            }}>
              <Text style={styles.gameOverButtonText}>{t.settings}</Text>
            </TouchableOpacity>
          </View>
        </TouchableWithoutFeedback>
      )}

      {gameState === 'gameOver' && (
        <View style={styles.gameOverOverlay}>
          <Text style={styles.gameOverText}>{t.gameOver}</Text>
          <Text style={styles.gameOverScore}>{t.score}: {finalScore}</Text>
          <TouchableOpacity style={styles.gameOverButton} onPress={startGame}>
            <Text style={styles.gameOverButtonText}>{t.playAgain}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.gameOverButton} onPress={() => setGameState('menu')}>
            <Text style={styles.gameOverButtonText}>{t.menu}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Overlay de ayuda de teclado solo en desktop y en playing/pausa */}
      {(isDesktop && (gameState === 'playing' || gameState === 'paused')) && (
        <View style={styles.keyboardHelp}>
          <Text style={styles.keyboardHelpTitle}>{t.keyboardHelp}</Text>
          <Text style={styles.keyboardHelpRow}><Text style={styles.key}>A</Text> / <Text style={styles.key}>D</Text> — {t.move}</Text>
          <Text style={styles.keyboardHelpRow}><Text style={styles.key}>R</Text> — {t.rotate}</Text>
          <Text style={styles.keyboardHelpRow}><Text style={styles.key}>Espacio</Text> — {t.drop}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f23',
  },
  menuContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: '#888',
    marginBottom: 40,
  },
  startButton: {
    backgroundColor: '#00d4ff',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 8,
    marginBottom: 30,
  },
  startButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f0f23',
  },
  instructions: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  gameContainer: {
    flex: 1,
    padding: Platform.OS === 'ios' ? 5 : 10,
  },
  gameBoardContainer: {
    flex: 1,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-start', // Cambiado de 'center' a 'flex-start' para subir la cuadrícula
    width: '100%',
    paddingTop: Platform.OS === 'ios' ? 50 : 50, // Aumentado para bajar la cuadrícula
  },
  leftControl: {
    position: 'absolute',
    left: 10,
    top: Platform.OS === 'ios' ? '40%' : '50%', // Subido más para iOS
    transform: [{ translateY: -40 }],
  },
  rightControl: {
    position: 'absolute',
    right: 10,
    top: Platform.OS === 'ios' ? '40%' : '50%', // Subido más para iOS
    transform: [{ translateY: -40 }],
  },
  gameHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Platform.OS === 'ios' ? 0 : 10,
    paddingHorizontal: Platform.OS === 'ios' ? 5 : 0,
  },
  pauseButton: {
    backgroundColor: '#ff6b35',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
  },
  pauseButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  pauseOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pauseText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#00d4ff',
  },
  gameOverOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  gameOverText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#ff6b35',
    marginBottom: 10,
  },
  gameOverScore: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 30,
  },
  gameOverButton: {
    backgroundColor: '#00d4ff',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  gameOverButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f0f23',
  },
  keyboardHelp: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 15,
    borderRadius: 10,
    zIndex: 5,
  },
  keyboardHelpTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 10,
    textAlign: 'center',
  },
  keyboardHelpRow: {
    fontSize: 16,
    color: '#888',
    marginBottom: 5,
    textAlign: 'center',
  },
  key: {
    fontWeight: 'bold',
    color: '#00d4ff',
  },
  settingsButton: {
    backgroundColor: '#222',
    paddingHorizontal: 40,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  settingsButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00d4ff',
  },
  settingsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#0f0f23',
  },
  settingsTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 30,
  },
  settingsOption: {
    fontSize: 18,
    color: '#888',
    marginBottom: 40,
    textAlign: 'center',
  },
  settingsOptionButton: {
    backgroundColor: '#222',
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 8,
    marginBottom: 18,
    width: 220,
    alignItems: 'center',
  },
  settingsOptionButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#00d4ff',
  },
  settingsBackButton: {
    backgroundColor: '#00d4ff',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },
  settingsBackButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f0f23',
  },
  languageListContainer: {
    backgroundColor: '#111',
    borderRadius: 8,
    marginBottom: 18,
    width: 220,
    alignItems: 'center',
    paddingVertical: 8,
  },
  languageItem: {
    paddingVertical: 10,
    width: '100%',
    alignItems: 'center',
  },
  languageItemText: {
    fontSize: 18,
    color: '#00d4ff',
  },
  musicListContainer: {
    backgroundColor: '#111',
    borderRadius: 8,
    marginBottom: 18,
    width: 220,
    alignItems: 'center',
    paddingVertical: 12,
  },
  musicLabel: {
    fontSize: 18,
    color: '#00d4ff',
    marginBottom: 8,
  },
  musicVolumeText: {
    fontSize: 16,
    color: '#00d4ff',
    marginTop: 4,
    marginBottom: 8,
  },
  musicToggleButton: {
    paddingHorizontal: 30,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 8,
  },
  musicToggleButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f0f23',
  },
  // Zonas táctiles invisibles para la mitad inferior
  touchZoneContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '50%',
    width: '100%',
    zIndex: 20,
    flexDirection: 'row',
    pointerEvents: 'box-none',
  },
  touchZoneLeft: {
    flex: 1,
    height: '100%',
    backgroundColor: 'rgba(255,0,0,0.12)', // Rojo leve
  },
  touchZoneRight: {
    flex: 1,
    height: '100%',
    backgroundColor: 'rgba(0,0,255,0.12)', // Azul leve
  },
  touchZoneDown: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '25%',
    backgroundColor: 'rgba(255,255,0,0.12)', // Amarillo leve
    zIndex: 22,
  },
  touchZoneUp: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '25%',
    width: '100%',
    backgroundColor: 'rgba(0,255,255,0.12)', // Cyan leve
    zIndex: 23,
  },
  dpadContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 10,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
    pointerEvents: 'box-none',
  },
  dpadButton: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(30,30,40,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(0,212,255,0.4)',
    shadowColor: '#00d4ff',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  dpadUp: {
    top: 0,
    left: '50%',
    marginLeft: -40,
  },
  dpadDown: {
    bottom: 0,
    left: '50%',
    marginLeft: -40,
  },
  dpadLeft: {
    top: 90,
    left: '50%',
    marginLeft: -150,
  },
  dpadRight: {
    top: 90,
    left: '50%',
    marginLeft: 70,
  },
  dpadIcon: {
    fontSize: 36,
    color: '#00d4ff',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
  },
  nextPieceContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    flex: 1,
  },
});