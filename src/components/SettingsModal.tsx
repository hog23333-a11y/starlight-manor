import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  Globe,
  RefreshCw,
  RotateCcw,
  Save,
  Sliders,
  Trash2,
  UserCog,
  X
} from 'lucide-react';
import manorLayoutJson from '../../data/manor.layout.json';
import { soundEngine } from '../audio/soundEngine';
import { manorBridge } from '../services/bridge';
import type {
  CharactersData,
  GameSettings,
  GirlProfile,
  LocalModelStatus,
  ManorLayout,
  TimeOfDay
} from '../types/game';

const LAYOUT = manorLayoutJson as ManorLayout;

interface SettingsModalProps {
  settings: GameSettings;
  characters: CharactersData;
  initialTab?: 'ai' | 'girls' | 'world';
  initialGirlId?: string;
  onClose: () => void;
  onSettingsSaved: (next: GameSettings) => void;
  onCharactersSaved: (next: CharactersData) => void;
}

const API_PRESETS = [
  { label: '小米 MiMo', baseUrl: 'https://token-plan-cn.xiaomimimo.com/v1', model: 'mimo-v2.6-pro' },
  { label: 'OpenAI 官方', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { label: '本地 Ollama', baseUrl: 'http://127.0.0.1:11434/v1', model: 'qwen2.5:3b' }
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  characters,
  initialTab = 'ai',
  initialGirlId,
  onClose,
  onSettingsSaved,
  onCharactersSaved
}) => {
  const [tab, setTab] = useState<'ai' | 'girls' | 'world'>(initialTab);
  const [draftSettings, setDraftSettings] = useState<GameSettings>(() => structuredClone(settings));
  const [draftChars, setDraftChars] = useState<CharactersData>(() => structuredClone(characters));
  const [selectedGirlId, setSelectedGirlId] = useState<string>(
    initialGirlId || characters.girls[0]?.id || 'girl_01'
  );

  const [showKey, setShowKey] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [fetchFeedback, setFetchFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [localStatus, setLocalStatus] = useState<LocalModelStatus | null>(null);
  const [warmingUp, setWarmingUp] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string>('');
  const [showPromptPreview, setShowPromptPreview] = useState(false);

  useEffect(() => {
    manorBridge.getLocalModelStatus().then(setLocalStatus).catch(() => {});
    const unsub = manorBridge.onLocalModelProgress((st) => setLocalStatus(st));
    return unsub;
  }, []);

  const flashBanner = (msg: string) => {
    setSaveBanner(msg);
    setTimeout(() => setSaveBanner(''), 2600);
  };

  const handleSaveSettings = async (override?: GameSettings) => {
    const target = override ?? draftSettings;
    const saved = await manorBridge.saveSettings(target);
    onSettingsSaved(saved);
    soundEngine.updateSettings(saved.audio);
    flashBanner('设置已保存并立即生效！');
  };

  const handleFetchModels = async () => {
    soundEngine.playUiClick();
    setFetchingModels(true);
    setFetchFeedback(null);
    const res = await manorBridge.fetchApiModels(
      draftSettings.api.baseUrl,
      draftSettings.api.apiKey
    );
    setFetchingModels(false);

    if (res.ok) {
      const nextModel = res.models.includes(draftSettings.api.model)
        ? draftSettings.api.model
        : res.models[0] || '';
      const updated: GameSettings = {
        ...draftSettings,
        api: {
          ...draftSettings.api,
          availableModels: res.models,
          model: nextModel
        }
      };
      setDraftSettings(updated);
      await handleSaveSettings(updated);
      setFetchFeedback({
        ok: true,
        text: `连接成功 (${res.latencyMs}ms)，共拉取到 ${res.models.length} 个可用模型并已自动保存！`
      });
    } else {
      setFetchFeedback({
        ok: false,
        text: res.error || '拉取模型失败'
      });
    }
  };

  const handleDownloadModel = async () => {
    soundEngine.playUiClick();
    const st = await manorBridge.downloadLocalModel();
    setLocalStatus(st);
  };

  const handleWarmup = async () => {
    soundEngine.playUiClick();
    setWarmingUp(true);
    await handleSaveSettings();
    const st = await manorBridge.warmupLocalModel();
    setLocalStatus(st);
    setWarmingUp(false);
  };

  const handlePickCustomModel = async () => {
    const filePath = await manorBridge.selectCustomGgufFile();
    if (!filePath) return;
    const next: GameSettings = {
      ...draftSettings,
      local: { ...draftSettings.local, customModelPath: filePath }
    };
    setDraftSettings(next);
    await handleSaveSettings(next);
    const st = await manorBridge.getLocalModelStatus();
    setLocalStatus(st);
  };

  const selectedGirl =
    draftChars.girls.find((g) => g.id === selectedGirlId) || draftChars.girls[0];

  const updateSelectedGirl = (patch: Partial<GirlProfile>) => {
    setDraftChars((prev) => ({
      ...prev,
      girls: prev.girls.map((g) => (g.id === selectedGirl.id ? { ...g, ...patch } : g))
    }));
  };

  const toggleFavoriteRoom = (roomId: string) => {
    const exists = selectedGirl.favoriteRooms.includes(roomId);
    const nextRooms = exists
      ? selectedGirl.favoriteRooms.filter((r) => r !== roomId)
      : [...selectedGirl.favoriteRooms, roomId];
    if (nextRooms.length === 0) return;
    updateSelectedGirl({ favoriteRooms: nextRooms });
  };

  const handleSaveCharacters = async () => {
    soundEngine.playUiClick();
    const savedChars = await manorBridge.saveCharacters(draftChars);
    onCharactersSaved(savedChars);
    await handleSaveSettings();
    flashBanner(`已保存「${selectedGirl.name}」及主角设定！`);
  };

  const handleResetGirl = async () => {
    soundEngine.playUiClick();
    const next = await manorBridge.resetGirlProfile(selectedGirl.id);
    setDraftChars(next);
    onCharactersSaved(next);
    flashBanner(`已恢复「${selectedGirl.name}」的默认档案`);
  };

  const handleResetAll = async () => {
    if (!window.confirm('确定要恢复全部设置与 12 位少女的默认档案吗？（已保存的聊天记录不会被删）')) {
      return;
    }
    const res = await manorBridge.resetAllSettings();
    setDraftSettings(res.settings);
    setDraftChars(res.characters);
    onSettingsSaved(res.settings);
    onCharactersSaved(res.characters);
    flashBanner('已恢复全部默认设定');
  };

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(34, 21, 13, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '18px',
        zIndex: 40
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div
        className="wood-panel"
        style={{
          width: 'min(1080px, 96vw)',
          height: 'min(720px, 92vh)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Top Navigation Bar */}
        <div
          style={{
            padding: '12px 20px',
            background: '#FFF6E5',
            borderBottom: '2px solid #DEC09A',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              className={`cozy-btn ${tab === 'ai' ? 'cozy-btn-primary' : ''}`}
              onClick={() => setTab('ai')}
            >
              <Cpu size={15} />
              AI 模型与协议
            </button>
            <button
              className={`cozy-btn ${tab === 'girls' ? 'cozy-btn-primary' : ''}`}
              onClick={() => setTab('girls')}
            >
              <UserCog size={15} />
              12 位少女设定工坊
            </button>
            <button
              className={`cozy-btn ${tab === 'world' ? 'cozy-btn-primary' : ''}`}
              onClick={() => setTab('world')}
            >
              <Sliders size={15} />
              画面、音效与存档
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {saveBanner && (
              <span
                style={{
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: '#3D6B40',
                  background: '#E3F3E4',
                  padding: '4px 10px',
                  borderRadius: '999px'
                }}
              >
                {saveBanner}
              </span>
            )}
            <button
              className="cozy-btn"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
            >
              <X size={15} />
              关闭 (Esc)
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 22px', minHeight: 0 }}>
          {tab === 'ai' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Mode Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div
                  onClick={() => {
                    const next = { ...draftSettings, aiMode: 'api' as const };
                    setDraftSettings(next);
                    handleSaveSettings(next);
                  }}
                  style={{
                    cursor: 'pointer',
                    padding: '14px 16px',
                    borderRadius: '14px',
                    border:
                      draftSettings.aiMode === 'api'
                        ? '3px solid #CF823A'
                        : '2px solid #D8BA94',
                    background: draftSettings.aiMode === 'api' ? '#FFF2DC' : '#FFFDF8'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '15px' }}>
                    <Globe size={18} color="#CF823A" />
                    <span>模式 A：接入外部 AI 模型（OpenAI 兼容协议）</span>
                    {draftSettings.aiMode === 'api' && <CheckCircle2 size={17} color="#3D6B40" />}
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#755640', marginTop: '6px' }}>
                    支持小米 MiMo、OpenAI、DeepSeek、Ollama 等标准接口，填好地址和密钥即可拉取模型列表
                  </div>
                </div>

                <div
                  onClick={() => {
                    const next = { ...draftSettings, aiMode: 'local' as const };
                    setDraftSettings(next);
                    handleSaveSettings(next);
                  }}
                  style={{
                    cursor: 'pointer',
                    padding: '14px 16px',
                    borderRadius: '14px',
                    border:
                      draftSettings.aiMode === 'local'
                        ? '3px solid #649A67'
                        : '2px solid #D8BA94',
                    background: draftSettings.aiMode === 'local' ? '#EEF7EE' : '#FFFDF8'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '15px' }}>
                    <Cpu size={18} color="#4B804E" />
                    <span>模式 B：内置小参数本地模型（免 API 离线聊）</span>
                    {draftSettings.aiMode === 'local' && <CheckCircle2 size={17} color="#3D6B40" />}
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#755640', marginTop: '6px' }}>
                    内置 Qwen2.5-0.5B 本地推理引擎 + 瞬时离线轻语兜底，不连外网也能随时聊天
                  </div>
                </div>
              </div>

              {/* API Configuration */}
              <div
                style={{
                  background: '#FFFDF8',
                  border: '2px solid #DEC09A',
                  borderRadius: '14px',
                  padding: '16px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px' }}>外部 API 连接设置</h3>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {API_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        className="cozy-btn"
                        style={{ padding: '4px 10px', fontSize: '11.5px' }}
                        onClick={() =>
                          setDraftSettings((prev) => ({
                            ...prev,
                            api: { ...prev.api, baseUrl: p.baseUrl, model: p.model }
                          }))
                        }
                      >
                        填入 {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '12.5px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                      服务商地址（Base URL，自动兼容 /v1）
                    </label>
                    <input
                      className="cozy-input"
                      value={draftSettings.api.baseUrl}
                      placeholder="https://token-plan-cn.xiaomimimo.com/v1"
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          api: { ...prev.api, baseUrl: e.target.value }
                        }))
                      }
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '12.5px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                      API 密钥（API Key）
                    </label>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <input
                        className="cozy-input"
                        type={showKey ? 'text' : 'password'}
                        value={draftSettings.api.apiKey}
                        placeholder="请输入你的 API Key（本地加密存储于用户目录）"
                        onChange={(e) =>
                          setDraftSettings((prev) => ({
                            ...prev,
                            api: { ...prev.api, apiKey: e.target.value }
                          }))
                        }
                      />
                      <button
                        className="cozy-btn"
                        type="button"
                        onClick={() => setShowKey((s) => !s)}
                        title={showKey ? '隐藏密钥' : '显示密钥'}
                      >
                        {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    className="cozy-btn cozy-btn-primary"
                    disabled={fetchingModels}
                    onClick={handleFetchModels}
                  >
                    <RefreshCw size={15} />
                    {fetchingModels ? '正在连接并拉取模型…' : '测试连接并拉取可用模型列表'}
                  </button>

                  {fetchFeedback && (
                    <span
                      style={{
                        fontSize: '12.5px',
                        fontWeight: 600,
                        color: fetchFeedback.ok ? '#3D6B40' : '#A9384A'
                      }}
                    >
                      {fetchFeedback.text}
                    </span>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '12.5px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                      从已拉取列表选择模型
                    </label>
                    <select
                      className="cozy-select"
                      value={draftSettings.api.model}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          api: { ...prev.api, model: e.target.value }
                        }))
                      }
                    >
                      {Array.from(
                        new Set([
                          ...draftSettings.api.availableModels,
                          ...(draftSettings.api.model ? [draftSettings.api.model] : [])
                        ])
                      ).map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: '12.5px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                      或手动输入模型 ID
                    </label>
                    <input
                      className="cozy-input"
                      value={draftSettings.api.model}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          api: { ...prev.api, model: e.target.value }
                        }))
                      }
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '12.5px', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                      创意温度 ({draftSettings.api.temperature.toFixed(2)})
                    </label>
                    <input
                      type="range"
                      min="0.1"
                      max="1.4"
                      step="0.05"
                      value={draftSettings.api.temperature}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          api: { ...prev.api, temperature: Number(e.target.value) }
                        }))
                      }
                      style={{ width: '100%', marginTop: '8px' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    className="cozy-btn cozy-btn-sage"
                    onClick={() => handleSaveSettings()}
                  >
                    <Save size={15} />
                    保存 API 配置
                  </button>
                </div>
              </div>

              {/* Local GGUF Model Section */}
              <div
                style={{
                  background: '#FFFDF8',
                  border: '2px solid #DEC09A',
                  borderRadius: '14px',
                  padding: '16px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, fontSize: '16px' }}>内置小参数本地模型（Qwen2.5-0.5B）</h3>
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      padding: '3px 10px',
                      borderRadius: '999px',
                      background:
                        localStatus?.state === 'loaded' || localStatus?.state === 'ready'
                          ? '#E3F3E4'
                          : '#FCEAD2',
                      color:
                        localStatus?.state === 'loaded' || localStatus?.state === 'ready'
                          ? '#3D6B40'
                          : '#8C4D27'
                    }}
                  >
                    状态：
                    {localStatus?.state === 'loaded'
                      ? '已加载到内存（秒回）'
                      : localStatus?.state === 'ready'
                      ? '本地模型已就绪'
                      : localStatus?.state === 'downloading'
                      ? `正在下载 (${localStatus.downloadProgress}%)`
                      : localStatus?.state === 'loading'
                      ? '正在加载模型…'
                      : localStatus?.state === 'error'
                      ? `加载提示: ${localStatus.errorMessage}`
                      : '未检测到本地文件（将自动使用离线轻语兜底）'}
                  </span>
                </div>

                <div style={{ fontSize: '12px', color: '#755640' }}>
                  当前路径：{localStatus?.modelPath || '未设置'}
                  {localStatus && localStatus.sizeBytes > 0
                    ? ` · ${(localStatus.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
                    : ''}
                  {` · ${localStatus?.backendInfo || ''}`}
                </div>

                {localStatus?.state === 'downloading' && (
                  <div
                    style={{
                      width: '100%',
                      height: '10px',
                      background: '#F0DEC4',
                      borderRadius: '999px',
                      overflow: 'hidden'
                    }}
                  >
                    <div
                      style={{
                        width: `${localStatus.downloadProgress}%`,
                        height: '100%',
                        background: '#649A67',
                        transition: 'width 0.2s ease'
                      }}
                    />
                  </div>
                )}

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {(localStatus?.state === 'missing' || localStatus?.state === 'error') && (
                    <button className="cozy-btn cozy-btn-primary" onClick={handleDownloadModel}>
                      <Download size={15} />
                      一键下载 Qwen2.5-0.5B 本地模型 (~469MB)
                    </button>
                  )}

                  <button
                    className="cozy-btn cozy-btn-sage"
                    disabled={warmingUp || localStatus?.state === 'missing'}
                    onClick={handleWarmup}
                  >
                    <Cpu size={15} />
                    {warmingUp ? '正在预热加载…' : '预热 / 测试本地模型'}
                  </button>

                  <button className="cozy-btn" onClick={handlePickCustomModel}>
                    <FolderOpen size={15} />
                    导入其他 .gguf 模型
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'girls' && selectedGirl && (
            <div style={{ display: 'grid', gridTemplateColumns: '230px 1fr', gap: '16px', height: '100%' }}>
              {/* Left 12 Girls List */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  overflowY: 'auto',
                  paddingRight: '4px'
                }}
              >
                {draftChars.girls.map((g) => {
                  const active = g.id === selectedGirl.id;
                  return (
                    <button
                      key={g.id}
                      onClick={() => setSelectedGirlId(g.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 10px',
                        borderRadius: '12px',
                        border: active ? '2.5px solid #CF823A' : '1.5px solid #DFC29D',
                        background: active ? '#FFEED4' : '#FFFDF8',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <img
                        src={g.portraitPath}
                        alt={g.name}
                        className="pixel-art"
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '8px',
                          background: '#FDF6E9',
                          border: `1.5px solid ${g.accentColor}`
                        }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: '13.5px', color: '#4B2E1E' }}>
                          {g.name}
                        </div>
                        <div style={{ fontSize: '11px', color: '#8A6347' }}>
                          {LAYOUT.rooms.find((r) => r.id === g.homeRoom)?.name || '大宅'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Editor */}
              <div
                style={{
                  background: '#FFFDF8',
                  border: '2px solid #DEC09A',
                  borderRadius: '14px',
                  padding: '16px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                {/* Player Name Quick Edit */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    background: '#FDF4E3',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1.5px solid #E5C8A2'
                  }}
                >
                  <img
                    src="./assets/sprites/player_portrait.png"
                    alt="主角"
                    className="pixel-art"
                    style={{ width: '36px', height: '36px' }}
                  />
                  <span style={{ fontSize: '12.5px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    主角称呼：
                  </span>
                  <input
                    className="cozy-input"
                    style={{ maxWidth: '180px', padding: '5px 10px' }}
                    value={draftSettings.playerName}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({ ...prev, playerName: e.target.value }))
                    }
                  />
                  <span style={{ fontSize: '11.5px', color: '#8A6347' }}>
                    （12 位少女聊天时会这样称呼你）
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <img
                    src={selectedGirl.portraitPath}
                    alt={selectedGirl.name}
                    className="pixel-art"
                    style={{
                      width: '72px',
                      height: '72px',
                      borderRadius: '12px',
                      background: '#FDF6E9',
                      border: `2.5px solid ${selectedGirl.accentColor}`
                    }}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', flex: 1 }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700 }}>姓名</label>
                      <input
                        className="cozy-input"
                        value={selectedGirl.name}
                        onChange={(e) => updateSelectedGirl({ name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 700 }}>昵称 / 小名</label>
                      <input
                        className="cozy-input"
                        value={selectedGirl.nickname}
                        onChange={(e) => updateSelectedGirl({ nickname: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700 }}>性格特点（AI 核心提示词）</label>
                  <textarea
                    className="cozy-textarea"
                    rows={2}
                    value={selectedGirl.personality}
                    onChange={(e) => updateSelectedGirl({ personality: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700 }}>人物背景与经历</label>
                  <textarea
                    className="cozy-textarea"
                    rows={3}
                    value={selectedGirl.background}
                    onChange={(e) => updateSelectedGirl({ background: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700 }}>说话风格与口癖</label>
                  <input
                    className="cozy-input"
                    value={selectedGirl.speechStyle}
                    onChange={(e) => updateSelectedGirl({ speechStyle: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700 }}>初次见面开场白</label>
                  <input
                    className="cozy-input"
                    value={selectedGirl.greeting}
                    onChange={(e) => updateSelectedGirl({ greeting: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 700, display: 'block', marginBottom: '6px' }}>
                    平时喜欢逛的房间（影响她的日常随机散步路线）
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {LAYOUT.rooms.map((r) => {
                      const checked = selectedGirl.favoriteRooms.includes(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => toggleFavoriteRoom(r.id)}
                          style={{
                            padding: '4px 10px',
                            fontSize: '12px',
                            borderRadius: '999px',
                            cursor: 'pointer',
                            border: checked ? '1.5px solid #CF823A' : '1.5px solid #D9C3A3',
                            background: checked ? '#FCE3BE' : '#FFFDF8',
                            color: '#4B2E1E',
                            fontWeight: checked ? 700 : 500
                          }}
                        >
                          {checked ? '✓ ' : ''}
                          {r.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    className="cozy-btn"
                    style={{ fontSize: '11.5px', padding: '4px 10px' }}
                    onClick={() => setShowPromptPreview((p) => !p)}
                  >
                    {showPromptPreview ? '收起 AI 系统提示词预览' : '查看她实际发给 AI 的人设提示词'}
                  </button>
                  {showPromptPreview && (
                    <pre
                      style={{
                        marginTop: '8px',
                        padding: '10px',
                        background: '#F8ECD7',
                        borderRadius: '10px',
                        fontSize: '11.5px',
                        whiteSpace: 'pre-wrap',
                        color: '#5E3B28'
                      }}
                    >
                      {`角色：${selectedGirl.name}（${selectedGirl.nickname}）\n对话对象：${draftSettings.playerName || '惑格'}\n性格与规则：${selectedGirl.personality.replace(/\{\{user\}\}/gi, draftSettings.playerName || '惑格')}\n背景：${selectedGirl.background.replace(/\{\{user\}\}/gi, draftSettings.playerName || '惑格')}\n说话风格：${selectedGirl.speechStyle.replace(/\{\{user\}\}/gi, draftSettings.playerName || '惑格')}\n\n【全局输出约束（6条）】\n1. 禁止机器人化/科技词/学术名词/数据汇报/自造词\n2. 语言口语化、生活化，拒绝复杂高深表达\n3. 贴合生活实际，不发散、不深入\n4. 严禁比喻、拟人、借代、象征等修辞手法\n5. 禁止用任何事物比喻或代指${draftSettings.playerName || '惑格'}\n6. 简单直接表达角色本质意图`}
                    </pre>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingTop: '6px' }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button className="cozy-btn" onClick={handleResetGirl}>
                      <RotateCcw size={14} />
                      恢复默认人设
                    </button>
                    <button
                      className="cozy-btn cozy-btn-danger"
                      onClick={async () => {
                        await manorBridge.clearGirlMemory(selectedGirl.id);
                        flashBanner(`已清空与「${selectedGirl.name}」的聊天记忆`);
                      }}
                    >
                      <Trash2 size={14} />
                      清空她的记忆
                    </button>
                  </div>

                  <button className="cozy-btn cozy-btn-primary" onClick={handleSaveCharacters}>
                    <Save size={15} />
                    保存人物设定
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'world' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '720px' }}>
              <div
                style={{
                  background: '#FFFDF8',
                  border: '2px solid #DEC09A',
                  borderRadius: '14px',
                  padding: '16px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px'
                }}
              >
                <h3 style={{ margin: 0, fontSize: '16px' }}>大宅光影与镜头</h3>
                <div>
                  <label style={{ fontSize: '13px', fontWeight: 700, display: 'block', marginBottom: '6px' }}>
                    当前时间光影（也会同步告诉 AI 少女们）
                  </label>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    {(
                      [
                        ['day', '白昼暖阳'],
                        ['dusk', '橘色黄昏'],
                        ['night', '暖灯夜晚']
                      ] as Array<[TimeOfDay, string]>
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        className={`cozy-btn ${draftSettings.timeOfDay === val ? 'cozy-btn-primary' : ''}`}
                        onClick={() =>
                          setDraftSettings((prev) => ({ ...prev, timeOfDay: val }))
                        }
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '13px', fontWeight: 700 }}>
                    镜头缩放倍率 ({draftSettings.graphics.zoom.toFixed(2)}x)
                  </label>
                  <input
                    type="range"
                    min="0.95"
                    max="1.85"
                    step="0.05"
                    value={draftSettings.graphics.zoom}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        graphics: { ...prev.graphics, zoom: Number(e.target.value) }
                      }))
                    }
                    style={{ width: '100%' }}
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={draftSettings.graphics.showMinimap}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        graphics: { ...prev.graphics, showMinimap: e.target.checked }
                      }))
                    }
                  />
                  在右上角显示大宅小地图与 12 位少女位置雷达
                </label>
              </div>

              <div
                style={{
                  background: '#FFFDF8',
                  border: '2px solid #DEC09A',
                  borderRadius: '14px',
                  padding: '16px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <h3 style={{ margin: 0, fontSize: '16px' }}>温馨音乐与音效</h3>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={draftSettings.audio.bgmEnabled}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        audio: { ...prev.audio, bgmEnabled: e.target.checked }
                      }))
                    }
                  />
                  开启温馨八音盒背景旋律
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={draftSettings.audio.sfxEnabled}
                    onChange={(e) =>
                      setDraftSettings((prev) => ({
                        ...prev,
                        audio: { ...prev.audio, sfxEnabled: e.target.checked }
                      }))
                    }
                  />
                  开启脚步声、推门与对话提示音效
                </label>

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'space-between', marginTop: '8px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      className="cozy-btn"
                      onClick={() => manorBridge.openUserDataFolder()}
                    >
                      <FolderOpen size={15} />
                      打开存档与配置文件目录
                    </button>
                    <button className="cozy-btn cozy-btn-danger" onClick={handleResetAll}>
                      <RotateCcw size={15} />
                      恢复全部默认
                    </button>
                  </div>

                  <button
                    className="cozy-btn cozy-btn-primary"
                    onClick={() => handleSaveSettings()}
                  >
                    <Save size={15} />
                    保存画面与音效设置
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
