"""Window layout: panels, tabs and status bar."""

import tkinter as tk
from datetime import datetime
from tkinter import scrolledtext, ttk

from mt5_bot.dependencies import MATPLOTLIB_AVAILABLE
from mt5_bot.settings import GUI_UPDATE_INTERVAL_MS


class LayoutMixin:
    """Window layout: panels, tabs and status bar."""

    def setup_gui(self):
        """Initialize the advanced GUI components"""
        # Create main paned window
        main_paned = ttk.PanedWindow(self.root, orient=tk.HORIZONTAL)
        main_paned.pack(fill=tk.BOTH, expand=True, padx=5, pady=5)

        # Left panel - Strategy monitoring and configuration
        left_frame = ttk.Frame(main_paned)
        main_paned.add(left_frame, weight=1)

        # Right panel - Charts and terminal output
        right_frame = ttk.Frame(main_paned)
        main_paned.add(right_frame, weight=2)

        # Setup left panel
        self.setup_left_panel(left_frame)

        # Setup right panel
        self.setup_right_panel(right_frame)

        # Status bar
        self.create_status_bar()

    def setup_left_panel(self, parent):
        """Setup the left panel with strategy monitoring"""
        # Connection status
        conn_frame = ttk.LabelFrame(parent, text="Connection Status", padding="5")
        conn_frame.pack(fill=tk.X, pady=(0, 5))

        self.connection_status_label = ttk.Label(
            conn_frame, text="Disconnected", foreground="red", font=("Arial", 10, "bold")
        )
        self.connection_status_label.pack(side=tk.LEFT)

        self.connect_button = ttk.Button(conn_frame, text="Connect", command=self.toggle_connection)
        self.connect_button.pack(side=tk.RIGHT)

        # Control buttons
        control_frame = ttk.LabelFrame(parent, text="Monitoring Controls", padding="5")
        control_frame.pack(fill=tk.X, pady=(0, 5))

        # First row: Start/Stop buttons
        buttons_row = ttk.Frame(control_frame)
        buttons_row.pack(fill=tk.X, pady=(0, 5))

        self.start_button = ttk.Button(buttons_row, text="Start Monitoring", command=self.start_monitoring)
        self.start_button.pack(side=tk.LEFT, padx=(0, 5))

        self.stop_button = ttk.Button(
            buttons_row, text="Stop Monitoring", command=self.stop_monitoring, state=tk.DISABLED
        )
        self.stop_button.pack(side=tk.LEFT)

        self.reset_mem_button = ttk.Button(buttons_row, text=" Reset Memory", command=self.reset_strategy_memory)
        self.reset_mem_button.pack(side=tk.LEFT, padx=(5, 0))

        # Second row: UTC offset selector
        utc_row = ttk.Frame(control_frame)
        utc_row.pack(fill=tk.X)

        ttk.Label(utc_row, text="Broker UTC Offset:").pack(side=tk.LEFT, padx=(0, 5))
        # Set initial value based on loaded offset
        initial_offset = f"UTC+{self.broker_utc_offset}"
        self.utc_offset_var = tk.StringVar(value=initial_offset)
        self.utc_offset_combo = ttk.Combobox(
            utc_row, textvariable=self.utc_offset_var, values=["UTC+1", "UTC+2", "UTC+3"], state="readonly", width=10
        )
        self.utc_offset_combo.pack(side=tk.LEFT, padx=(5, 10))
        self.utc_offset_combo.bind("<<ComboboxSelected>>", self.on_utc_offset_change)

        ttk.Label(utc_row, text="(Change for Summer/Winter)", font=("Arial", 8)).pack(side=tk.LEFT, padx=(5, 0))

        # Strategy phase tracking
        phase_frame = ttk.LabelFrame(parent, text="Strategy Phase Tracking", padding="5")
        phase_frame.pack(fill=tk.BOTH, expand=True, pady=(0, 5))

        # Create notebook for different views
        self.left_notebook = ttk.Notebook(phase_frame)
        self.left_notebook.pack(fill=tk.BOTH, expand=True)

        # Strategy phases tab
        self.create_strategy_phases_tab()

        # Configuration tab
        self.create_configuration_tab()

        # Indicators tab
        self.create_indicators_tab()

    def setup_right_panel(self, parent):
        """Setup the right panel with charts and terminal"""
        # Create notebook for different views
        self.right_notebook = ttk.Notebook(parent)
        self.right_notebook.pack(fill=tk.BOTH, expand=True)

        # Charts tab
        if MATPLOTLIB_AVAILABLE:
            self.create_charts_tab()
        else:
            self.create_no_charts_tab()

        # Terminal output tab
        self.create_terminal_tab()

        # Window markers tab
        self.create_window_markers_tab()

    def create_strategy_phases_tab(self):
        """Create the strategy phase tracking tab"""
        phases_frame = ttk.Frame(self.left_notebook)
        self.left_notebook.add(phases_frame, text=" Strategy Phases")

        # Strategy list with phases
        columns = ("Symbol", "Phase", "Direction", "Pullback Count", "Window Active", "Last Update")
        self.phases_tree = ttk.Treeview(phases_frame, columns=columns, show="headings", height=12)

        for col in columns:
            self.phases_tree.heading(col, text=col)
            if col == "Symbol":
                self.phases_tree.column(col, width=80)
            elif col == "Phase":
                self.phases_tree.column(col, width=120)
            else:
                self.phases_tree.column(col, width=90)

        scrollbar_phases = ttk.Scrollbar(phases_frame, orient=tk.VERTICAL, command=self.phases_tree.yview)
        self.phases_tree.configure(yscrollcommand=scrollbar_phases.set)

        self.phases_tree.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)
        scrollbar_phases.pack(side=tk.RIGHT, fill=tk.Y)

        # Bind selection event
        self.phases_tree.bind("<<TreeviewSelect>>", self.on_strategy_phase_select)

    def create_configuration_tab(self):
        """Create the configuration viewer tab"""
        config_frame = ttk.Frame(self.left_notebook)
        self.left_notebook.add(config_frame, text=" Configuration")

        # Symbol selector
        selector_frame = ttk.Frame(config_frame)
        selector_frame.pack(fill=tk.X, pady=(0, 5))

        ttk.Label(selector_frame, text="Symbol:").pack(side=tk.LEFT)
        self.symbol_var = tk.StringVar()
        self.symbol_combo = ttk.Combobox(selector_frame, textvariable=self.symbol_var, state="readonly", width=15)
        self.symbol_combo.pack(side=tk.LEFT, padx=(5, 0))
        self.symbol_combo.bind("<<ComboboxSelected>>", self.on_symbol_config_select)

        # Configuration display
        self.config_text = scrolledtext.ScrolledText(config_frame, height=15, font=("Consolas", 9))
        self.config_text.pack(fill=tk.BOTH, expand=True)

    def create_indicators_tab(self):
        """Create the technical indicators tab"""
        indicators_frame = ttk.Frame(self.left_notebook)
        self.left_notebook.add(indicators_frame, text=" Indicators")

        # Indicators display
        self.indicators_text = scrolledtext.ScrolledText(indicators_frame, height=15, font=("Consolas", 9))
        self.indicators_text.pack(fill=tk.BOTH, expand=True)

    def create_terminal_tab(self):
        """Create the terminal output tab"""
        terminal_frame = ttk.Frame(self.right_notebook)
        self.right_notebook.add(terminal_frame, text=" Terminal Output")

        # Terminal display
        self.terminal_text = scrolledtext.ScrolledText(
            terminal_frame, height=25, font=("Consolas", 9), bg="black", fg="green", insertbackground="white"
        )
        self.terminal_text.pack(fill=tk.BOTH, expand=True, pady=(0, 5))

        # Configure terminal colors
        self.terminal_text.tag_config("NORMAL", foreground="white")
        self.terminal_text.tag_config("WAITING_PULLBACK", foreground="yellow")
        self.terminal_text.tag_config("WAITING_BREAKOUT", foreground="orange")
        self.terminal_text.tag_config("SIGNAL", foreground="cyan")
        self.terminal_text.tag_config("ERROR", foreground="red")
        self.terminal_text.tag_config("SUCCESS", foreground="lime")
        self.terminal_text.tag_config("INFO", foreground="lightblue")

        # Terminal controls
        terminal_controls = ttk.Frame(terminal_frame)
        terminal_controls.pack(fill=tk.X)

        ttk.Button(terminal_controls, text="Clear Terminal", command=self.clear_terminal).pack(side=tk.LEFT)
        ttk.Button(terminal_controls, text="Save Log", command=self.save_terminal_log).pack(side=tk.LEFT, padx=(5, 0))

    def create_window_markers_tab(self):
        """Create the window markers tracking tab"""
        markers_frame = ttk.Frame(self.right_notebook)
        self.right_notebook.add(markers_frame, text=" Window Markers")

        # Window markers display
        columns = ("Symbol", "Direction", "Window Start", "Window End", "Breakout Level", "Status")
        self.markers_tree = ttk.Treeview(markers_frame, columns=columns, show="headings", height=20)

        for col in columns:
            self.markers_tree.heading(col, text=col)
            self.markers_tree.column(col, width=100)

        scrollbar_markers = ttk.Scrollbar(markers_frame, orient=tk.VERTICAL, command=self.markers_tree.yview)
        self.markers_tree.configure(yscrollcommand=scrollbar_markers.set)

        self.markers_tree.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)
        scrollbar_markers.pack(side=tk.RIGHT, fill=tk.Y)

    def create_status_bar(self):
        """Create the status bar at the bottom"""
        self.status_frame = ttk.Frame(self.root)
        self.status_frame.pack(fill=tk.X, side=tk.BOTTOM)

        self.status_label = ttk.Label(self.status_frame, text="Ready", relief=tk.SUNKEN, anchor=tk.W)
        self.status_label.pack(side=tk.LEFT, fill=tk.X, expand=True, padx=(5, 2), pady=2)

        self.time_label = ttk.Label(self.status_frame, text="", relief=tk.SUNKEN, anchor=tk.E, width=20)
        self.time_label.pack(side=tk.RIGHT, padx=(2, 5), pady=2)

        # Update time every second
        self.update_time()

    def update_time(self):
        """Update the time display"""
        current_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        self.time_label.config(text=current_time)
        self.root.after(GUI_UPDATE_INTERVAL_MS, self.update_time)
