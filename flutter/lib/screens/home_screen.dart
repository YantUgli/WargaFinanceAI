import 'package:flutter/material.dart';

import '../theme/warga_theme.dart';
import 'chat_screen.dart';
import 'dashboard_screen.dart';
import 'history_screen.dart';
import 'profile_screen.dart';
import 'setting_screen.dart';

// Satu menu di bilah bawah: tema per tab + warna penanda (swatch).
class _Tab {
  const _Tab(
    this.label,
    this.icon,
    this.selectedIcon,
    this.theme,
    this.swatch,
    this.screen,
  );
  final String label;
  final IconData icon;
  final IconData selectedIcon;
  final ThemeData theme;
  final Color swatch;
  final Widget screen;
}

// Layar utama setelah login.
// Menampung 5 menu lewat bilah bawah (requirement UAS: minimal 5 menu).
// Tiap tab memakai satu warna pecahan rupiah sebagai field: Buku Kas & Riwayat
// ungu Rp10.000, Catat biru Rp50.000. Profil & Setting netral (kertas + tinta).
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _index = 0;

  static final List<_Tab> _tabs = [
    _Tab(
      'Buku Kas',
      Icons.account_balance_wallet_outlined,
      Icons.account_balance_wallet,
      WargaTheme.bukukas,
      Denomination.bukukas.field,
      const DashboardScreen(),
    ),
    _Tab(
      'Catat',
      Icons.chat_bubble_outline,
      Icons.chat_bubble,
      WargaTheme.catat,
      Denomination.catat.field,
      const ChatScreen(),
    ),
    _Tab(
      'Riwayat',
      Icons.receipt_long_outlined,
      Icons.receipt_long,
      WargaTheme.bukukas,
      Denomination.bukukas.field,
      const HistoryScreen(),
    ),
    _Tab(
      'Profil',
      Icons.person_outline,
      Icons.person,
      WargaTheme.base,
      Warna.lineStrong,
      const ProfileScreen(),
    ),
    _Tab(
      'Setting',
      Icons.settings_outlined,
      Icons.settings,
      WargaTheme.base,
      Warna.lineStrong,
      const SettingScreen(),
    ),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      // IndexedStack menjaga state tiap layar tetap hidup saat berpindah menu.
      body: IndexedStack(
        index: _index,
        children: [
          for (final t in _tabs) Theme(data: t.theme, child: t.screen),
        ],
      ),
      bottomNavigationBar: _TabBar(
        tabs: _tabs,
        index: _index,
        onSelect: (i) => setState(() => _index = i),
      ),
    );
  }
}

// Bilah bawah putih 64px: swatch 4px warna tiap tab, tab aktif tebal.
class _TabBar extends StatelessWidget {
  const _TabBar({
    required this.tabs,
    required this.index,
    required this.onSelect,
  });

  final List<_Tab> tabs;
  final int index;
  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Warna.sheet,
      child: DecoratedBox(
        decoration: const BoxDecoration(
          border: Border(top: BorderSide(color: Warna.line)),
        ),
        child: SafeArea(
          top: false,
          child: SizedBox(
            height: 64,
            child: Row(
              children: [
                for (int i = 0; i < tabs.length; i++)
                  Expanded(
                    child: _item(tabs[i], i == index, () => onSelect(i)),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _item(_Tab tab, bool active, VoidCallback onTap) {
    final color = active ? Warna.ink : Warna.inkMuted;
    return Semantics(
      button: true,
      selected: active,
      label: tab.label,
      excludeSemantics: true,
      child: InkWell(
        onTap: onTap,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              curve: WargaTheme.easeOutQuint,
              width: active ? 28 : 16,
              height: 4,
              decoration: BoxDecoration(
                color: tab.swatch,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            const SizedBox(height: 6),
            Icon(active ? tab.selectedIcon : tab.icon, size: 22, color: color),
            const SizedBox(height: 2),
            Text(
              tab.label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: WargaType.style(12, active ? 700 : 500, 1.2, color: color),
            ),
          ],
        ),
      ),
    );
  }
}
