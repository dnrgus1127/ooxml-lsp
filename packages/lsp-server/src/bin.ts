#!/usr/bin/env node
import { createServer } from "./server.js";

const connection = createServer();
connection.listen();
