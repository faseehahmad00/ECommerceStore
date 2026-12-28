import { Module } from "@medusajs/framework/utils"
import PostexModuleService from "./service"

export const POSTEX_MODULE = "postex"

export default Module(POSTEX_MODULE, {
  service: PostexModuleService,
})
